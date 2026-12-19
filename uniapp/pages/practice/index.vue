<template>
  <view class="study practice">
    <view class="mast">
      <view><image class="study-icon" src="/static/study-practice.svg" style="filter:brightness(0) invert(1)"/> 我的随堂练习</view>
      <view class="summary"><text>{{pending}}</text> 道待作答　·　已提交 {{tasks.length-pending}} 道</view>
    </view>
    <view v-if="loading" class="sheet">正在读取练习…</view>
    <view v-else-if="error" class="sheet">{{error}}<button @click="load">重试</button></view>
    <view v-else-if="!tasks.length" class="sheet">老师还没有布置练习。</view>
    <template v-else>
      <StudySearch :query="query" placeholder="搜索学科、知识点或题干" @change="query=$event"/>
      <view class="tabs">
        <button v-for="(t,i) in ['待作答','已提交','答错题']" :key="t" :class="{primary:tab===i}" @click="tab=i">{{t}} {{[pending,tasks.length-pending,wrong][i]}}</button>
      </view>
      <view v-if="!shown.length" class="sheet">{{query.trim()?'当前分类没有匹配的练习':tab===2?'暂无答错的题目':tab?'暂无提交记录':'已完成全部练习'}}</view>
      <view class="sheet" v-for="t in shown" :key="t.id">
        <view class="row"><text class="tag"><image class="study-icon" src="/static/study-book.svg"/> {{t.course}} · {{t.topic}}</text><text>{{t.date}}</text></view>
        <view class="question">{{t.question}}</view>
        <button v-for="(o,i) in t.options" :key="i" class="option" :disabled="t.choice!=null || saving"
          :class="{selected:!tab && choices[t.id]===i,right:tab && t.correct===i,wrong:tab && t.choice===i && t.correct!==i}"
          @click="choose(t.id,i)">{{letters[i]}}　{{o}}</button>
        <template v-if="t.choice!=null">
          <view class="result">{{t.choice===t.correct?'答对了':'我的答案 '+letters[t.choice]+'　正确答案 '+letters[t.correct]}}</view>
          <view class="analysis">{{t.explanation}}</view>
          <button v-if="t.choice!==t.correct" class="secondary" @click="collect(t)"><image class="study-icon" src="/static/study-review.svg"/> 整理到错题本</button>
        </template>
        <template v-else>
          <view class="note">每题仅可提交一次，提交后可查看解析。</view>
          <button class="primary" :disabled="saving || choices[t.id]==null" @click="submit(t)">提交答案</button>
        </template>
      </view>
    </template>
  </view>
</template>
<script>
import request from '@/utils/request'
import StudySearch from '@/components/StudySearch.vue'
import {practiceList} from '@/utils/studyFilter'
export default {
  components:{StudySearch},
  data:()=>({tasks:[],query:'',choices:{},tab:0,loading:true,saving:false,error:'',letters:'ABCD',latest:''}),
  computed:{
    pending(){return this.tasks.filter(t=>t.choice==null).length},
    wrong(){return this.tasks.filter(t=>t.choice!=null && t.choice!==t.correct).length},
    shown(){return practiceList(this.tasks,this.tab,this.query,this.latest)}
  },
  onLoad(){this.load()},
  onPullDownRefresh(){this.load().finally(()=>uni.stopPullDownRefresh())},
  methods:{
    async load(){
      this.loading=true
      this.error=''
      try{
        const result=await request.get('/student/practice')
        if(!Array.isArray(result.data))throw Error(result.msg||'获取失败')
        this.tasks=result.data
        if(!this.pending && this.tab===0)this.tab=1
        else if(this.pending===this.tasks.length)this.tab=0
      }catch(e){this.error=e.message}
      finally{this.loading=false}
    },
    choose(id,i){this.choices={...this.choices,[id]:i}},
    async submit(t){
      if(t.choice!=null || this.saving || this.choices[t.id]==null)return
      this.saving=true
      try{
        const res=await request.post('/student/practice/'+t.id,{choice:this.choices[t.id]})
        if(Number(res.code)!==200)throw Error(res.msg || '提交失败')
        this.query=''
        this.latest=t.id
        this.tab=1
        uni.pageScrollTo({scrollTop:0,duration:0})
      }catch(e){uni.showToast({title:e.message,icon:'none'})}
      finally{await this.load();this.saving=false}
    },
    collect(t){uni.navigateTo({url:'/pages/mistakes/index?practice='+encodeURIComponent(t.id)})}
  }
}
</script>
<style scoped>
.practice{color:#172d59;font-size:14px;overflow-wrap:anywhere}
.mast{padding:20px;background:linear-gradient(115deg,#132e6a,#4168ff);border-radius:22px;color:white}
.summary text{font-size:36px;font-weight:800}
.tabs{display:flex;gap:10px;margin:14px 0}
.practice button{border-radius:12px;background:#ebf0ff;color:#26429d;font-size:14px;margin:0;padding:10px 14px;line-height:1.6}
.practice button::after{border:0}
.practice .sheet{padding:16px;margin:12px 0}
.practice .primary{color:white;background:#315bff}
.primary[disabled]{opacity:.5}
.row,.note{font-size:12px;color:#647597;margin-bottom:12px}
.tag,.result{color:#2450c7;font-weight:700}
.question,.analysis,.option{white-space:pre-wrap;text-align:left;line-height:1.7}
.question{font-size:16px;font-weight:700}
.practice .option{text-align:left;white-space:pre-wrap;background:#f3f6fc;margin:10px 0;color:#182f62;border:1px solid transparent}
.practice .selected,.practice .right{border-color:#315bff;background:#e6edff;color:#193fbc}
.practice .wrong{border-color:#ff994c;background:#fff2e8;color:#9a4104}
.analysis{margin:10px 0}
.practice .tabs button{flex:1;padding:10px 2px;font-size:13px}
.practice .tabs{gap:6px}
.row{gap:6px;flex-wrap:wrap}
.tag{display:flex;align-items:center;gap:4px;background:#eef3ff;border-radius:9px;padding:5px 8px}
</style>
