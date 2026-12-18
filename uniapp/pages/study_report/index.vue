<template>
  <view class="study report-page">
    <view v-if="loading" class="state">正在生成学情报告…</view>
    <view v-else-if="error" class="state">{{error}}<button @click="load">重试</button></view>
    <template v-else-if="report">
      <view class="actions">
        <text>在打印界面选择「另存为 PDF」</text>
        <button @click="exportPdf">导出 PDF</button>
      </view>
      <button v-if="partial" class="partial" @click="load">部分数据未能加载，点击重试</button>
      <navigator v-if="losses.length" class="notebook" :url="'/pages/mistakes/index?examId='+encodeURIComponent(examId)+'&quiz='+(quiz?1:0)">
        <text>＋ 记录本场错题</text><text>{{losses.length}} 门有失分　›</text>
      </navigator>
      <view id="report-paper" class="paper">
        <view class="mast">
          <view class="top"><text>闲学　/　个人学情报告</text><text>{{report.exam.examDate}}</text></view>
          <view class="title">{{report.exam.examName}}</view>
          <view class="by">{{name}}　·　{{quiz?'测试':'考试'}}</view>
          <view class="top metrics">
            <view>总分得分率<view class="big">{{pct(report.current)}}</view></view>
            <view>较上场（百分点）<view class="big">{{diff(report.delta)}}</view></view>
            <view>已出分科目<view class="big">{{valid.length}} / {{report.subjects.length}}</view></view>
          </view>
        </view>
        <view class="columns">
          <view class="stack">
            <view class="block">
              <view class="head"><text>得分率趋势</text><text class="tag">近 {{report.trend.length}} 场</text></view>
              <image class="plot trend" :src="trend" mode="aspectFit" aria-label="历次总分得分率"/>
              <view class="caption">截至本场，按各科满分合计计算。缺考或待录场次留空。</view>
            </view>
            <view class="block">
              <view class="head"><text>学科表现</text><text class="tag">得分率</text></view>
              <view v-if="radar" class="legend">● 本人 <text v-if="hasMeans">　● 年级平均</text></view>
              <image v-if="radar" class="plot radar" :src="radar" mode="aspectFit" aria-label="各科得分率雷达图"/>
              <view v-else class="caption">雷达图适用于 3 至 10 门有效科目，详见下表。</view>
              <view class="line labels"><text>科目</text><text>本人</text><text>年级平均</text><text>差值</text></view>
              <view v-for="s in report.subjects" :key="s.courseId" class="line">
                <text>{{s.course}}</text><text>{{s.status==='absent'?'缺考':s.subject==null?'待录':pct(s.own)}}</text>
                <text>{{pct(s.mean)}}</text><text :class="s.gap<0?'down':'up'">{{diff(s.gap)}}</text>
              </view>
              <view class="caption">差值和较上场变化均以百分点计。</view>
            </view>
          </view>
          <view class="stack">
            <view class="block">
              <view class="head"><text>学科差异</text><text class="tag amber">本场</text></view>
              <view v-if="report.gap==null">有效科目不足两门，暂不比较。</view>
              <view v-else-if="report.gap===0">本场有效科目的得分率相同。</view>
              <view v-else>{{report.strong.course}}得分率最高（{{pct(report.strong.own)}}），{{report.weak.course}}最低（{{pct(report.weak.own)}}），相差 {{report.gap}} 个百分点。</view>
            </view>
            <view class="block">
              <view class="head"><text>近 7 天学习投入</text><text class="tag">{{days[0].slice(5)}} 至 {{days[6].slice(5)}}</text></view>
              <template v-if="week">
                <view class="amount">{{week.total}} 分钟　·　打卡 {{week.days}} 天</view>
                <image class="plot week" :src="bars" mode="aspectFit" aria-label="近七日学习分钟数"/>
              </template>
              <view v-else>打卡数据暂不可用</view>
              <view class="caption">按报告生成日回看，仅统计已记录的学习时间。</view>
            </view>
            <view class="block">
              <view class="head">教师评语</view>
              <view class="quote">{{report.exam.proposal || '老师暂未填写本场评语'}}</view>
            </view>
            <view class="block">
              <view class="head">下一步怎么学</view>
              <view class="tip" v-for="(tip,i) in report.advice" :key="i"><text>{{i+1}}</text><view>{{tip}}</view></view>
              <view v-if="week && week.days===0" class="tip">本周还没有打卡记录。完成一次复习后，到学习中心记录用时。</view>
            </view>
          </view>
        </view>
        <view class="foot">闲学 · {{days[6]}} 生成　｜　包含个人成绩，请妥善保管</view>
      </view>
    </template>
  </view>
</template>
<script>
import { lostSubjects } from '@/utils/mistakes'
import request,{currentUser} from '@/utils/request'
import { configurable } from '@/utils/endpoint'
import { getReport } from '@/api/scores'
import { getEfficiencyByDateRange } from '@/api/learning'
import { daysEnding,studyWeek,makeReport } from '@/utils/studyReport'
import { trendPlot,radarPlot,weekPlot } from '@/utils/reportPlots'
export default {
  data:()=>({examId:'',quiz:false,loading:true,error:'',version:0,partial:false,report:null,name:'',days:[],week:null,trend:'',radar:'',bars:''}),
  computed:{losses(){return lostSubjects(this.report.subjects)},hasMeans(){return this.valid.every(s=>s.mean!=null)},valid(){return this.report.subjects.filter(s=>s.own!=null)}},
  onLoad(options){this.examId=options.examId;this.quiz=options.quiz==='1';this.load()},
  onUnload(){this.version++;this.removeCopy()},
  onPullDownRefresh(){this.load().finally(()=>uni.stopPullDownRefresh())},
  methods:{
    pct(v){return v==null?'—':v+'%'},
    diff(v){return v==null?'—':(v>0?'+':'')+v},
    removeCopy(){
      document.getElementById('report-print')?.remove()
      document.documentElement.classList.remove('printing-study')
    },
    async load(){
      const version=++this.version
      this.removeCopy()
      this.loading=true
      this.error=''
      const user=currentUser()
      this.name=user.name || user.username || '同学'
      const days=daysEnding(new Date())
      try{
        const [history,detail,logs]=await Promise.all([
          request.get('/user/score/growth',{params:{quiz:this.quiz}}),
          getReport(this.examId).catch(()=>null),
          getEfficiencyByDateRange({startDate:days[0],endDate:days[6]}).catch(()=>null)
        ])
        if(version!==this.version)return
        if(Number(history.code)!==200 || !Array.isArray(history.data)) throw Error('成绩获取失败，请稍后重试')
        const report=makeReport(history.data,this.examId,detail?.scores)
        const week=studyWeek(days,Number(logs?.code)===200?logs.data:null)
        this.partial=!detail || !week
        this.report=report
        this.week=week
        this.days=days
        this.trend=trendPlot(report.trend)
        this.radar=radarPlot(report.subjects)
        this.bars=week?weekPlot(days,week):''
      }catch(e){if(version===this.version)this.error=e.message || '报告生成失败'}
      finally{if(version===this.version)this.loading=false}
    },
    async exportPdf(){
      this.removeCopy()
      const copy=document.getElementById('report-paper').cloneNode(true)
      copy.id='report-print'
      const charts=[this.trend,this.radar,this.bars].filter(Boolean)
      const images=Array.from(copy.querySelectorAll('.plot')).map((el,i)=>{
        const img=document.createElement('img')
        img.className=el.className
        img.src=charts[i]
        el.replaceWith(img)
        return img
      })
      document.body.appendChild(copy)
      document.documentElement.classList.add('printing-study')
      try{
        await Promise.all(images.map(img=>img.decode?img.decode():Promise.resolve()))
        if(!copy.isConnected)return
        if(configurable) location.href='xianxue-print://report'
        else window.print()
      }catch{uni.showToast({title:'图表未就绪，请重试',icon:'none'})}
    }
  }
}
</script>
<style>
.report-page{max-width:700px}
.report-page .actions,.paper .top,.paper .head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.report-page .actions{margin-bottom:14px;font-size:12px;color:#607394}
.report-page .actions button{background:#315bf1;color:white;min-height:36px;font-weight:600;flex-shrink:0}
.report-page button.partial{color:#ac4a0a;margin-bottom:12px}
.paper{color:#192f54;font-size:14px;line-height:1.65;overflow-wrap:anywhere}
.paper .mast{padding:19px;border-radius:20px;background:radial-gradient(circle at 96% 15%,#6989fe,transparent 52%),linear-gradient(120deg,#172f69,#2456f5);color:white}
.mast .top,.mast .by{font-size:12px}
.mast .title{font-size:20px;font-weight:700;margin:12px 0 1px}
.mast .metrics{border-top:1px solid #ffffff44;padding-top:12px;margin-top:14px}
.mast .big{font-size:21px;font-weight:700}
.paper .block{padding:16px;margin-top:13px;background:#fff;border-radius:17px;border:1px solid #e7edff;break-inside:avoid}
.paper .head{font-weight:bold;font-size:16px;margin-bottom:10px}
.paper .head:before{content:'';width:4px;height:16px;background:#315bf1;border-radius:4px}
.paper .head{justify-content:flex-start}
.paper .tag{margin-left:auto;background:#eef2ff;color:#3058ed;border-radius:8px;font-size:11px;padding:3px 8px}
.paper .amber{color:#b34f06;background:#fff0e0}
.paper .caption,.paper .foot,.paper .labels{font-size:12px;color:#64779a}
.paper .foot{text-align:center;margin:15px 0}
.paper .legend{text-align:center;color:#3058ed;font-size:12px}
.paper .legend text,.paper .legend uni-text,.paper .down{color:#bc530d}
.paper .line{display:grid;grid-template-columns:1fr 1fr 1fr .7fr;gap:4px;text-align:right;padding:7px 0;border-bottom:1px solid #edf1f9;font-variant-numeric:tabular-nums}
.paper .line>:first-child{text-align:left}
.paper .plot{width:100%;display:block}
.paper .line,.paper .tip{break-inside:avoid}
.paper .stack{min-width:0}
.mast .metrics>uni-view{min-width:0}
@media(max-width:360px){.mast .metrics{font-size:11px;gap:2px}.mast .big{font-size:18px}}
.paper .trend{height:148px}
.paper .radar{height:211px}
.paper .week{height:108px}
.paper .up,.paper .amount{color:#3058ed;font-weight:600}
.paper .quote{white-space:pre-wrap;background:#fff5ec;border-radius:12px;padding:12px;color:#72451d}
.paper .tip{display:flex;gap:9px;margin-top:10px}
.paper .tip>uni-text{flex:none;border-radius:8px;width:23px;height:23px;background:#edf2ff;color:#3058ed;text-align:center}
#report-print{display:none}
@media print{
  @page{size:A4;margin:10mm}
  html.printing-study,html.printing-study body{height:auto!important;overflow:visible!important;background:white!important}
  html.printing-study body>:not(#report-print){display:none!important}
  #report-print{display:block;print-color-adjust:exact;-webkit-print-color-adjust:exact;font-size:13px}
  #report-print .columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
  #report-print .mast{padding:16px 22px}
  #report-print .metrics{justify-content:flex-start;gap:60px}
  #report-print .block{margin-top:10px;padding:12px}
  #report-print .line{padding:4px 0}
  #report-print .plot{object-fit:contain}
}
</style>
<style scoped>
.notebook{display:flex;justify-content:space-between;background:#fff0df;color:#974109;padding:14px;margin-bottom:12px;border-radius:14px;font-size:14px;font-weight:bold}
</style>
