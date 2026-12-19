<template>
  <view class="sprint">
    <view class="sky">
      <image class="target" src="/static/study-target.svg" mode="aspectFit" aria-hidden="true"/>
      <view class="eyebrow label"><image class="icon white" src="/static/study-flag.svg"/>复习倒计时 <text class="phase">{{phase}}</text></view>
      <view class="headline" v-if="plan.days>0">还剩 <text>{{plan.days}}</text> 天</view>
      <view class="headline" v-else>{{plan.days===0?'今天考试，放轻松':target?'目标日期已过':'安排今天的复习'}}</view>
      <view class="line">
        <picker mode="date" :start="today" :end="day(365)" :value="target>=today?target:day(7)" @change="save($event.detail.value,budget)">
          <view class="date label"><image class="icon white" src="/static/calendar-icon.svg"/>{{target || '选择考试日期'}}　▾</view>
        </picker>
        <button v-if="target" @click="save('',budget)">清除</button>
      </view>
    </view>
    <view class="hint">日期和时长仅保存在本机当前账号下。</view>
    <view class="line heading budget"><view class="label"><image class="icon" src="/static/study-time.svg"/>复习时长</view>
      <view class="line"><button v-for="m in [15,30,45]" :key="m" :class="{active:budget===m}" @click="save(target,m)">{{m}} 分</button></view>
    </view>
    <view v-if="loading" class="box">正在整理复习任务…</view>
    <template v-else>
      <button v-if="failed.length" class="retry" @click="load">{{failed.join('、')}}读取失败 · 点此重试</button>
      <view class="box">
        <view class="line heading"><view class="label"><image class="icon" src="/static/study-star.svg"/>今日建议</view><text class="badge">约 {{plan.minutes}} 分钟</text></view>
        <view class="hint">{{strategy}}</view>
        <view v-if="!plan.tasks.length" class="empty">{{failed.length?'已加载的项目暂无任务':'今天的任务已清空，休息一下吧'}}</view>
        <template v-for="(task,i) in plan.tasks" :key="task.kind+task.id">
          <view v-if="!task.minutes && plan.tasks[i-1]?.minutes" class="later">有余力再做</view>
          <button class="task line" @click="open(task)">
            <view class="tile" :class="task.kind">
              <image class="icon" :src="task.kind==='plan'?'/static/study-todo.svg':task.kind==='review'?'/static/study-review.svg':'/static/study-practice.svg'" mode="aspectFit"/>
            </view>
            <view class="body">{{task.title}}<view class="hint">{{task.detail}}</view></view>
            <view class="action label">{{task.minutes?task.minutes+' 分钟':'查看'}}<image class="arrow" src="/static/study-next.svg"/></view>
          </button>
        </template>
      </view>
      <view v-if="!failed.includes('错题本')" class="box">
        <view class="heading label"><image class="icon" src="/static/study-chart.svg"/>未来 7 天 · 错题复习量</view>
        <view class="week">
          <view v-for="d in week" :key="d.date" :class="{exam:target===d.date}">
            {{d.count}}<view class="bar" :style="{height:(4+54*d.count/peak)+'px'}"/>{{d.date.slice(5).replace('-','/')}}
          </view>
        </view>
        <view class="hint">按当前复习日期统计，答题后会更新。{{plan.days>0?'截至考试日，另有 '+plan.upcoming.length+' 道错题将到期。':''}}</view>
      </view>
    </template>
  </view>
</template>
<script>
import {day,bookKey,readBook} from '@/utils/mistakes'
import {sprint} from '@/utils/sprint'
import {reviewBook} from '@/api/mistakes'
import {getPlans} from '@/api/learning'
import request,{apiBase,currentUser} from '@/utils/request'

async function list(call){
  const res=await call
  if(Number(res.code)!==200||!Array.isArray(res.data))throw Error('读取失败')
  return res.data
}
export default {
  data:()=>({today:day(),target:'',budget:30,key:'',version:0,cards:[],plans:[],practice:[],failed:[],loading:true}),
  computed:{
    plan(){return sprint(this.today,this.target,this.budget,this.cards,this.plans,this.practice)},
    phase(){
      const d=this.plan.days
      return d==null||d<0?'日常复习':d<=3?'考前回顾':d<=7?'集中巩固':'分段备考'
    },
    strategy(){return this.phase==='考前回顾'?'优先回顾到期错题和紧急计划，避免临时加量。':'先做截止或逾期计划，再复习到期错题。每题预留 5 分钟。'},
    week(){
      return Array.from({length:7},(_,i)=>{
        const date=day(i+1,new Date(this.today+'T12:00:00'))
        return {date,count:this.cards.filter(c=>c.due===date).length}
      })
    },
    peak(){return Math.max(1,...this.week.map(d=>d.count))}
  },
  onShow(){this.load()},
  onHide(){this.version++},
  methods:{
    day,
    save(target,budget){
      this.target=target
      this.budget=budget
      try{uni.setStorageSync(this.key+'.sprint',{target,budget})}
      catch{uni.showToast({title:'本机保存失败',icon:'none'})}
    },
    async load(){
      const user=currentUser()
      if(!user.token||!user.roleId)return uni.reLaunch({url:'/pages/login/login'})
      const version=++this.version
      this.loading=true
      this.today=day()
      const key=this.key=bookKey(apiBase,user)
      const prefs=uni.getStorageSync(key+'.sprint')
      this.target=prefs?.target||''
      this.budget=[15,30,45].includes(prefs?.budget)?prefs.budget:30
      const results=await Promise.allSettled([
        Promise.resolve().then(()=>localStorage.getItem(key+'.cloud')==='1'?reviewBook(key):readBook(key)),
        list(getPlans()),list(request.get('/student/practice'))
      ])
      if(version!==this.version||currentUser().token!==user.token)return
      this.failed=[]
      ;[this.cards,this.plans,this.practice]=results.map((r,i)=>{
        if(r.status==='fulfilled'&&Array.isArray(r.value))return r.value
        this.failed.push(['错题本','学习计划','随堂练习'][i])
        return []
      })
      this.loading=false
    },
    open(task){
      if(task.kind==='plan'){
        uni.setStorageSync('inbox-plan',String(task.id))
        return uni.switchTab({url:'/pages/learning_center/index'})
      }
      uni.navigateTo({url:task.kind==='review'?'/pages/mistakes/index?review='+encodeURIComponent(task.id):'/pages/practice/index'})
    }
  }
}
</script>
<style scoped>
.sprint{background:#f4f6ff;color:#122858;padding:16px;min-height:100vh;font-size:14px}
.sky,.box{border-radius:20px;padding:18px;background:white;margin-bottom:10px}
.sky{position:relative;color:white;background:radial-gradient(circle at 95% 125%,#ff993d 0 18%,transparent 18.5%),repeating-radial-gradient(circle at 95% 125%,transparent 0 15px,#ffffff20 16px 17px),linear-gradient(118deg,#102369,#365bff)}
.eyebrow{font-size:13px;letter-spacing:1px}
.headline{font-size:23px;font-weight:bold;line-height:65px}
.headline text{font-size:42px}
.line,.week{display:flex;align-items:center;justify-content:space-between;gap:6px}
button,.date{font:inherit;line-height:30px;padding:0 10px;margin:0;background:#e7edff;color:#3153cf;border-radius:10px}
button:after{border:0}
.sky .line{justify-content:flex-start}
.sky button,.date{background:#ffffff26;color:white}
.heading{font-size:16px;font-weight:700;margin:18px 0 12px}
.box .heading{margin:0 0 8px}
.heading button,.badge,.retry,.action,.later{font-size:12px}
.active{background:#325aff;color:white}
.hint{font-size:12px;color:#60739a;line-height:1.6;font-weight:400}
.badge,.retry{background:#fff0de;color:#a44908;padding:4px 9px;border-radius:10px}
.retry{margin-bottom:10px}
.task{width:100%;padding:14px 0;background:white;text-align:left;color:#122858;line-height:1.55;border-top:1px solid #edf1fa;border-radius:0;margin-top:7px}
.body{flex:1;overflow-wrap:anywhere;font-weight:bold}
.label,.tile{display:flex;align-items:center;gap:6px}
.icon{width:20px;height:20px;flex-shrink:0}
.white{filter:brightness(0) invert(1);width:16px;height:16px}
.phase{background:#ffffff26;padding:3px 8px;border-radius:12px;font-size:11px}
.target{position:absolute;right:4%;top:13%;width:30%;height:64%;pointer-events:none}
.headline{position:relative}
.tile{width:38px;height:38px;justify-content:center;border-radius:12px;margin-right:5px;background:#eaf0ff}
.tile.plan{background:#fff1df}
.tile.practice{background:#f2edff}
.arrow{width:14px;height:14px}
.action{gap:2px}
@media(max-width:355px){.sprint{padding:10px}.box,.sky{padding:13px}.budget button{padding:0 7px}.target{width:25%;right:2%}.headline{font-size:19px}}
.action,.later{color:#3355d6}
.later,.empty{padding-top:14px}
.week{align-items:flex-end;font-size:11px;text-align:center;color:#506288;margin:18px 0 10px}
.bar{margin:6px auto;width:16px;border-radius:5px;background:linear-gradient(#709fff,#3156fa)}
.exam .bar{background:#ff8130}
</style>
