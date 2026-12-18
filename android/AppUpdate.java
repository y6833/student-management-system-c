package cn.xianxue.student.test;

import android.app.*;
import android.content.Intent;
import android.content.pm.*;
import android.widget.Toast;
import org.json.JSONObject;
import java.net.*;
import java.io.*;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.*;

final class AppUpdate {
    private final Activity activity;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private boolean busy;
    private AlertDialog prompt;

    AppUpdate(Activity activity){ this.activity=activity; }
    void close(){ worker.shutdownNow(); if(prompt!=null) prompt.dismiss(); }
    private void ui(Runnable callback){
        activity.runOnUiThread(()->{if(!activity.isFinishing() && !activity.isDestroyed()) callback.run();});
    }
    private void toast(String msg){Toast.makeText(activity,msg,Toast.LENGTH_LONG).show();}

    private void fetch(String address,OutputStream output,long limit) throws Exception {
        URL url=new URL(address);
        if(url.getUserInfo()!=null || url.getQuery()!=null || url.getRef()!=null ||
           !("https".equals(url.getProtocol()) || ("http".equals(url.getProtocol()) && MainActivity.isLan(url.getHost()))))
            throw new IOException();
        HttpURLConnection conn=(HttpURLConnection)url.openConnection();
        conn.setConnectTimeout(6000);
        conn.setReadTimeout(15000);
        conn.setInstanceFollowRedirects(false);
        conn.setUseCaches(false);
        try{
            if(conn.getResponseCode()!=200) throw new IOException();
            try(InputStream stream=conn.getInputStream()){
                byte[] buffer=new byte[16384];
                int n;
                while((n=stream.read(buffer))!=-1){
                    if((limit-=n)<0 || Thread.currentThread().isInterrupted()) throw new IOException();
                    output.write(buffer,0,n);
                }
            }
        } finally {conn.disconnect();}
    }

    void check(String base, boolean manual){
        if(busy || (prompt!=null && prompt.isShowing())) return;
        if(base==null || !base.endsWith("/sms")) return;
        busy=true;
        if(manual) toast("正在检查版本…");
        worker.execute(()->{
            try {
                ByteArrayOutputStream buffer=new ByteArrayOutputStream();
                fetch(base+"/app/android/latest",buffer,65536);
                JSONObject response=new JSONObject(buffer.toString("UTF-8"));
                if(!"200".equals(response.getString("code")))throw new IOException();
                JSONObject data=response.optJSONObject("data");
                PackageInfo installed=activity.getPackageManager().getPackageInfo(activity.getPackageName(),PackageManager.GET_SIGNATURES);
                if(data==null || data.getInt("code")<=installed.versionCode){
                    ui(()->{busy=false;if(manual)toast("已是最新版本 v"+installed.versionName);});
                    return;
                }
                int code=data.getInt("code");
                long size=data.getLong("size");
                String version=data.getString("version"), sha=data.getString("sha256"), notes=data.getString("notes");
                boolean required=data.getBoolean("mandatory");
                if(size<=0 || size>15*1024*1024 || !sha.matches("[0-9a-f]{64}") || !version.matches("[0-9]+\\.[0-9]+\\.[0-9]+"))throw new IOException();
                ui(()->{
                    busy=false;
                    prompt=new AlertDialog.Builder(activity)
                        .setTitle((required?"需要更新":"发现新版本")+" v"+version)
                        .setMessage("当前版本 v"+installed.versionName+"  ·  "+(size/1024)+" KB\n\n"+notes)
                        .setCancelable(!required)
                        .setNegativeButton(required?"退出应用":"稍后再说",(d,w)->{if(required) activity.finish();})
                        .setPositiveButton("下载更新",null).create();
                    prompt.show();
                    prompt.getButton(-1).setOnClickListener(v->download(base,code,size,sha,version,installed));
                });
            }catch(Exception e){ui(()->{busy=false;if(manual)toast("检查失败，请确认服务器地址和网络");});}
        });
    }

    private void download(String base,int code,long size,String sha,String version,PackageInfo installed){
        if(busy)return;
        busy=true;
        prompt.getButton(-1).setEnabled(false);
        prompt.getButton(-1).setText("正在下载…");
        worker.execute(()->{
            File apk=UpdateFile.file(activity);
            try {
                MessageDigest digest=MessageDigest.getInstance("SHA-256");
                try(OutputStream out=new java.security.DigestOutputStream(new FileOutputStream(apk),digest)){
                    fetch(base+"/app/android/"+code+".apk",out,size);
                }
                StringBuilder hash=new StringBuilder();
                for(byte b:digest.digest())hash.append(String.format("%02x",b&255));
                if(apk.length()!=size || !sha.contentEquals(hash))throw new IOException();
                PackageInfo info=activity.getPackageManager().getPackageArchiveInfo(apk.getPath(),PackageManager.GET_SIGNATURES);
                if(info==null || !installed.packageName.equals(info.packageName) || info.versionCode!=code ||
                   !version.equals(info.versionName) || installed.signatures==null || installed.signatures.length==0 ||
                   !Arrays.equals(installed.signatures,info.signatures)) throw new IOException();
                ui(()->{
                    busy=false;
                    if(!prompt.isShowing())return;
                    prompt.getButton(-1).setEnabled(true);
                    prompt.getButton(-1).setText("安装更新");
                    prompt.getButton(-1).setOnClickListener(v->install());
                    install();
                });
            }catch(Exception e){
                apk.delete();
                ui(()->{
                    busy=false;
                    if(!prompt.isShowing())return;
                    prompt.getButton(-1).setEnabled(true);
                    prompt.getButton(-1).setText("重新下载");
                    toast("下载或安装包校验失败，请重试");
                });
            }
        });
    }
    private void install(){
        try{
            Intent i=new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateFile.URI,"application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.startActivity(i);
        }catch(Exception e){toast("无法打开系统安装器，请检查安装权限");}
    }
}
