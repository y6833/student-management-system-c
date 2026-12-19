<template>
  <view class="study notices">
    <view class="sky flight-sky">
      <view><view class="label">校园通知 · 共 {{ items.length }} 条</view>
        <view class="total">{{ loading?'同步中…':error?'同步失败':unread?unread+' 条未读':'全部已读' }}</view></view>
      <button v-if="unread && !error" :disabled="busy || loading" @click="readAll">全部已读</button>
    </view>
    <StudySearch :query="query" placeholder="搜索通知标题或内容" @change="query=$event"/>
    <view class="filters">
      <button v-for="f in filters" :key="f.id" :class="{active:filter===f.id}" @click="filter=f.id">{{ f.name }}</button>
    </view>
    <button v-if="error" class="empty" @click="load">消息加载失败，点击重试</button>
    <view v-else-if="!loading && !visible.length" class="empty">{{ query.trim()?'当前分类没有匹配的通知':filter==='unread'?'没有未读通知':'暂无相关通知' }}</view>
    <button v-for="n in visible" v-else :key="n.key" class="notice" :disabled="busy" @click="open(n)">
      <view class="top">
        <view class="symbol"><image :src="'/static/'+kinds[n.type].icon+'.svg'" mode="aspectFit"/></view>
        <text class="kind">{{ kinds[n.type].title }}</text>
        <text v-if="!n.read" class="new">未读</text>
        <text class="date">{{ n.type==='plan'?'截止 ':'' }}{{ n.date }}</text>
      </view>
      <view class="name">{{ n.title }}</view><view class="body">{{ n.body }}</view>
      <view class="more">{{ kinds[n.type].action }} <image class="study-icon" src="/static/study-next.svg"/></view>
    </button>
  </view>
</template>
<script>
import {inbox,markRead} from '@/api/inbox'
import StudySearch from '@/components/StudySearch.vue'
import {matches} from '@/utils/studyFilter'
export default {
  components:{StudySearch},
  data:()=>({
    items:[], query:'', loading:false, busy:false, error:false, filter:'all', version:0,
    filters:[{id:'all',name:'全部'},{id:'unread',name:'未读'},{id:'exam',name:'成绩评语'},{id:'plan',name:'计划'},{id:'class',name:'公告'}],
    kinds:{
      score:{title:'成绩发布',icon:'study-graph',action:'查看成绩单'},
      comment:{title:'教师评语',icon:'study-star',action:'查看成绩单'},
      plan:{title:'计划提醒',icon:'study-time',action:'查看学习计划'},
      class:{title:'班级公告',icon:'bell',action:'进入班级群'}
    }
  }),
  computed:{
    unread(){return this.items.filter(n=>!n.read).length},
    visible(){
      return this.items.filter(n=>matches(this.query,n.title,n.body,this.kinds[n.type].title) && (this.filter==='all' || (this.filter==='unread' && !n.read) ||
        (this.filter==='exam' && ['score','comment'].includes(n.type)) || n.type===this.filter))
    }
  },
  onShow(){ this.load() },
  onPullDownRefresh(){ this.load().finally(()=>uni.stopPullDownRefresh()) },
  methods:{
    async load(){
      const version=++this.version
      this.loading=true
      this.error=false
      try{
        const data=await inbox()
        if(version===this.version) this.items=data.items
      }catch{if(version===this.version)this.error=true}
      finally{if(version===this.version)this.loading=false}
    },
    async mark(rows){
      if(this.busy || this.loading)return false
      this.busy=true
      try{
        if(rows.length) await markRead(rows.map(n=>n.key))
        rows.forEach(n=>{n.read=true})
        return true
      }catch(e){
        uni.showToast({title:e.message || '操作失败，请重试',icon:'none'})
        await this.load()
        return false
      }finally{this.busy=false}
    },
    readAll(){
      const rows=this.items.filter(n=>!n.read)
      uni.showModal({title:'全部标记已读',content:'将所有分类中的 '+rows.length+' 条未读通知标记为已读，包括班级公告。',success:r=>{if(r.confirm)this.mark(rows)}})
    },
    async open(n){
      if(!await this.mark(n.read?[]:[n]))return
      if(n.type==='plan'){
        uni.setStorageSync('inbox-plan',n.target)
        return uni.switchTab({url:'/pages/learning_center/index'})
      }
      const path=n.type==='class'?'/pages/group_chat/room?id=':'/pages/scores_student/scores_student?examId='
      uni.navigateTo({url:path+encodeURIComponent(n.target)})
    }
  }
}
</script>
<style scoped>
.notices{max-width:680px}
.sky,.top,.filters{display:flex;align-items:center}
.sky{border-radius:21px;justify-content:space-between;padding:22px 18px;color:white;background-color:#234de6}
.label{font-size:13px;opacity:.92}
.total{font-size:25px;font-weight:700;margin-top:6px}
.notices button{line-height:1.5;padding:0;margin:0;border:0;font-size:13px;color:#40557e;background:transparent}
.notices button::after{border:0}
.sky button{padding:8px 12px;background:white;border-radius:11px;color:#3058eb;font-weight:600}
.filters{justify-content:space-between;gap:2px;margin:16px 0}
.filters button{padding:7px 2px;flex:1;border-radius:10px}
.filters button:nth-child(3){flex:1.6}
.filters .active{background:#3058ef;color:white}
.notices .notice{display:block;width:100%;box-sizing:border-box;text-align:left;background:white;border-radius:18px;padding:15px 16px;margin-bottom:12px;box-shadow:0 5px 16px #12358e08;white-space:normal;overflow-wrap:anywhere}
.top{gap:7px}
.symbol{display:flex;padding:6px;border-radius:10px;background:#eef3ff}
.symbol image{height:18px;width:18px}
.kind,.more{font-weight:600;color:#3058eb}
.new{background:#fff0df;color:#b84b05;border-radius:6px;padding:1px 6px;font-size:11px}
.date{margin-left:auto;font-size:11px;color:#627498}
.name{margin:10px 0 4px;font-size:16px;font-weight:700;color:#17294e}
.body{color:#526587;font-size:14px;white-space:pre-wrap}
.more{display:flex;align-items:center;gap:4px;margin-top:10px;font-size:12px}
.notices .empty,.empty{padding:50px 0;text-align:center;width:100%;color:#627498}
</style>
