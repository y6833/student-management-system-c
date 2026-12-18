package cn.xianxue.student.test;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.IOException;
import java.io.ByteArrayInputStream;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOST = "app.xianxue.invalid";
    private WebView web;
    private AppUpdate updates;
    private ValueCallback<Uri[]> pending;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        updates = new AppUpdate(this);
        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets pad = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(pad.left,pad.top,pad.right,pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setBackgroundColor(0xfff5f7fe);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!HOST.equals(uri.getHost())) {
                    if ("http".equals(uri.getScheme()) && !isLan(uri.getHost())) {
                        return new WebResourceResponse("text/plain","UTF-8",403,"HTTPS Required",
                            Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
                    }
                    return null;
                }
                String path = uri.getPath();
                if ("/".equals(path)) path = "/index.html";
                if (path != null && !path.contains("..") && path.startsWith("/")) {
                    String ext = MimeTypeMap.getFileExtensionFromUrl(path);
                    String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    if ("js".equals(ext)) type = "application/javascript";
                    if ("svg".equals(ext)) type = "image/svg+xml";
                    try {
                        return new WebResourceResponse(type, null, getAssets().open(path.substring(1)));
                    } catch (IOException ignored) { }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",
                    Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (request.isForMainFrame() && "xianxue-print://report".equals(url.toString())) {
                    Uri page = Uri.parse(view.getUrl());
                    if (HOST.equals(page.getHost()) && page.getFragment()!=null && page.getFragment().startsWith("/pages/study_report/")) {
                        android.print.PrintManager manager=(android.print.PrintManager)getSystemService(PRINT_SERVICE);
                        if (manager==null) { toast("当前设备未提供打印服务"); return true; }
                        String title="闲学个人学情报告";
                        manager.print(title,view.createPrintDocumentAdapter(title),
                            new android.print.PrintAttributes.Builder().setMediaSize(android.print.PrintAttributes.MediaSize.ISO_A4).build());
                    }
                    return true;
                }
                if (request.isForMainFrame() && "xianxue-update".equals(url.getScheme())) {
                    if (HOST.equals(Uri.parse(view.getUrl()).getHost())) updates.check(url.getQueryParameter("api"),"manual".equals(url.getHost()));
                    return true;
                }
                if (HOST.equals(url.getHost())) return false;
                if (request.isForMainFrame() && ("https".equals(url.getScheme()) || "http".equals(url.getScheme()))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,url)); }
                    catch (android.content.ActivityNotFoundException | SecurityException e) { toast("未找到浏览器"); }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = cb;
                try {
                    // Switching servers adds a cache-busting query before the app route.
                    Uri page=Uri.parse(view.getUrl());
                    String route=page.getFragment();
                    if(params.isCaptureEnabled() && "http".equals(page.getScheme()) && HOST.equals(page.getAuthority())
                            && "/".equals(page.getPath()) && route!=null
                            && (route.equals("/pages/mistakes/index") || route.startsWith("/pages/mistakes/index?"))) {
                        PhotoFile.file(MainActivity.this).delete();
                        Intent camera=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                        camera.putExtra(android.provider.MediaStore.EXTRA_OUTPUT,PhotoFile.URI);
                        camera.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                        startActivityForResult(camera,8);
                    } else startActivityForResult(params.createIntent(),7);
                }
                catch (android.content.ActivityNotFoundException | SecurityException e) {
                    pending = null;
                    cb.onReceiveValue(null);
                    toast(params.isCaptureEnabled() ? "无法打开相机，请从相册选择" : "无法打开文件选择器");
                }
                return true;
            }
        });
        web.loadUrl("http://" + HOST + "/");
    }

    static boolean isLan(String host) {
        if (host == null || !host.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")) return false;
        String[] octets = host.split("\\.");
        for (String octet : octets) if (Integer.parseInt(octet) > 255) return false;
        int a = Integer.parseInt(octets[0]), b = Integer.parseInt(octets[1]);
        return a == 10 || (a == 172 && b >= 16 && b <= 31) || (a == 192 && b == 168);
    }

    private void toast(String text) { Toast.makeText(this,text,Toast.LENGTH_SHORT).show(); }

    @Override protected void onActivityResult(int code,int result,Intent data) {
        super.onActivityResult(code,result,data);
        if (code == 8) {
            revokeUriPermission(PhotoFile.URI,Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            if (pending!=null) {
                pending.onReceiveValue(result==RESULT_OK && PhotoFile.file(this).length()>0 ? new Uri[]{PhotoFile.URI}:null);
                pending=null;
            }
        } else if (code == 7 && pending != null) {
            Uri[] selected = WebChromeClient.FileChooserParams.parseResult(result,data);
            if (selected != null) for (Uri item : selected) {
                if (!"content".equals(item.getScheme())) { selected = null; break; }
            }
            pending.onReceiveValue(selected);
            pending = null;
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override protected void onDestroy() {
        if (pending != null) pending.onReceiveValue(null);
        PhotoFile.file(this).delete();
        updates.close();
        web.destroy();
        super.onDestroy();
    }
}
