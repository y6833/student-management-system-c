<template>
  <view v-if="enabled" class="server">
    <button class="server-link" :disabled="disabled" @click="open">
      <image src="/static/study-pin.svg" mode="aspectFit"/>服务器设置
      <text>{{ address }}</text> ›
    </button>
    <view v-if="visible" class="shade" @click.self="close">
      <view class="panel">
        <view class="caption"><text>校园网络</text><button @click="close">取消</button></view>
        <view class="headline">连接教学服务器</view>
        <view class="hint">填写学校提供的地址。局域网测试可直接填电脑 IP，默认端口 9001。</view>
        <input v-model="draft" :disabled="checking" placeholder="例如 192.168.1.8:9001" :maxlength="255" @input="clearResult" @confirm="probe"/>
        <view class="feedback" :class="{warn:problem}">{{ feedback || '测试连接不会发送账号、密码或登录凭证' }}</view>
        <view class="tools">
          <button :disabled="checking" @click="reset">恢复默认</button>
          <button class="test" :loading="checking" :disabled="checking" @click="probe">{{ problem ? '重新测试' : '测试连接' }}</button>
        </view>
        <view class="note">仅使用可信服务器。切换后需重新登录，HTTP 仅限测试账号使用。</view>
        <button class="apply" :disabled="!verified || checking" @click="apply">{{ verified === base ? '完成' : '切换并重新登录' }}</button>
      </view>
    </view>
  </view>
</template>
<script>
import axios from 'axios'
import { configurable, defaultBase, normalizeBase, switchBase } from '@/utils/endpoint'
import { apiBase } from '@/utils/request'
export default {
  props: { disabled:Boolean },
  data:()=>({enabled:configurable, base:apiBase, address:apiBase.replace(/^https?:\/\//,'').replace(/\/sms$/,''), draft:'', visible:false, feedback:'', problem:false, verified:'', checking:false, sequence:0}),
  methods:{
    clearResult(){ this.verified=''; this.feedback=''; this.problem=false },
    open(){ this.clearResult(); this.draft=this.base; this.visible=true },
    close(){ this.sequence++; this.visible=false; this.checking=false },
    reset(){ this.clearResult(); this.draft=defaultBase },
    async probe(){
      if(this.checking) return
      this.clearResult()
      const sequence=++this.sequence
      let base
      try { base=normalizeBase(this.draft) }
      catch(e){ this.problem=true; this.feedback=e instanceof TypeError?'请检查地址和端口':e.message; return }
      this.checking=true
      try {
        const result=await axios.get(base+'/student/learning/plans',{timeout:5000,withCredentials:false,validateStatus:status=>status===200 || status===401})
        if(sequence!==this.sequence) return
        if(Number(result.data?.code)!==401 || !result.data?.msg) throw Error()
        this.draft=base
        this.verified=base
        this.feedback='连接成功 · '+base
      } catch {
        if(sequence!==this.sequence) return
        this.problem=true
        this.feedback='连接失败，请检查服务器、端口和 Wi-Fi 后重试'
      } finally { if(sequence===this.sequence) this.checking=false }
    },
    apply(){
      if(!this.verified || this.verified!==this.draft) return
      if(this.verified===this.base) return this.close()
      try { switchBase(this.verified) }
      catch { this.problem=true; this.feedback='无法保存，请检查设备存储' }
    }
  }
}
</script>
<style scoped>
.server{margin:16px 0;color:#18315c;text-align:left}
.server button{display:flex;align-items:center;justify-content:center;border:0;font-size:14px;background:transparent;padding:0;color:#3059ed;margin:0;line-height:1.5}
.server button::after{border:0}
.server .server-link{width:100%;gap:7px;border-radius:14px;padding:12px;background:#e9efff}
.server-link image{width:18px;height:18px}
.server-link text{margin-left:auto;max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#52678e;font-size:12px}
.shade{position:fixed;inset:0;background:#10204470;z-index:999;display:flex;align-items:center;justify-content:center;padding:16px}
.panel{width:100%;max-width:420px;max-height:90vh;overflow:auto;box-sizing:border-box;border-radius:22px;background:white;padding:21px;box-shadow:0 24px 55px #15214324}
.caption,.tools{display:flex;align-items:center;justify-content:space-between}
.caption text{background:#fff0df;color:#b14b09;font-size:12px;border-radius:9px;padding:4px 8px}
.headline{font-size:21px;font-weight:700;margin:13px 0 6px}
.hint,.feedback,.note{font-size:13px;line-height:1.6;color:#56698a}
.panel input{border:1px solid #cddaff;border-radius:12px;height:44px;padding:0 11px;margin-top:15px;font-size:14px}
.feedback{margin:8px 0;overflow-wrap:anywhere;color:#3155da}
.warn{color:#bc4405}
.server .test{padding:8px 14px;border-radius:10px;background:#eaf0ff}
.note{margin:16px 0 10px;font-size:12px}
.server .apply{background:#3058f7;width:100%;color:white;border-radius:12px;height:44px;font-weight:600}
.server button[disabled]{opacity:.5}
</style>
