<template>
  <view class="coach">
    <view class="title">✦ AI 复盘</view>
    <input v-model="attempt" maxlength="500" placeholder="我当时怎么答的（选填）"/>
    <button :disabled="loading" :loading="loading" @click="confirm">{{card.photo?'识别题图并分析':'分析错因并出同类题'}}</button>
    <view v-if="error" class="warning">{{error}}</view>
    <view v-if="result">
      <view class="caption">AI 草稿 · 请核对原题、答案与解法</view>
      <view class="text">{{result.topic}}　/　{{result.question}}</view>
      <view class="text">{{result.analysis}}</view>
      <button @click="apply">用草稿填写题目、知识点和解析</button>
      <view class="title">同类自测 · 不计入班级成绩</view>
      <view class="text">{{result.quiz.question}}</view>
      <button v-for="(o,i) in result.quiz.options" :key="i" class="option"
        :class="{chosen:choice===i}" @click="choice=i">{{letters[i]}}　{{o}}</button>
      <view v-if="choice!=null" class="text">{{choice===result.quiz.correct?'答对了':'正确答案 '+letters[result.quiz.correct]}}　{{result.quiz.explanation}}</view>
    </view>
  </view>
</template>
<script>
import request from '@/utils/request'
export default {
  props:['card','course'],
  data:()=>({attempt:'',loading:false,result:null,error:'',choice:null,letters:'ABCD',source:''}),
  computed:{
    payload(){return {course:this.course,topic:this.card.topic,question:this.card.question,photo:this.card.photo||null,attempt:this.attempt}}
  },
  methods:{
    confirm(){
      if(!this.course?.trim() || (!this.card.photo && !this.card.question.trim())){
        this.error='请先填写科目并输入题目或选择题图'
        return
      }
      const input=this.payload
      uni.showModal({title:'确认发送给 AI 模型？',content:'将把学科、知识点、题目、作答'+(input.photo?'和题图':'')+'发给学校配置的模型服务。请先移除姓名、学号等个人信息。',confirmText:'发送',success:r=>{
        if(r.confirm)this.generate(input)
      }})
    },
    async generate(input){
      if(this.loading)return
      this.loading=true
      this.result=null
      this.error=''
      this.choice=null
      this.source=JSON.stringify(input)
      try{
        const res=await request.post('/student/practice/analyze',input,{timeout:140000})
        if(!res.data?.quiz)throw Error(res.msg||'模型暂不可用，可手动填写')
        if(this.source!==JSON.stringify(this.payload))throw Error('题目已变化，请重新分析')
        this.result=res.data
      }catch(e){this.error=e.message}finally{this.loading=false}
    },
    apply(){
      if(this.source!==JSON.stringify(this.payload)){this.error='内容已变化，请重新分析';return}
      uni.showModal({title:'采用 AI 草稿？',content:'将替换当前题目、知识点和解析，保存前仍可修改。',success:r=>{
        if(r.confirm)this.$emit('apply',this.result)
      }})
    }
  }
}
</script>
<style scoped>
.coach{padding:14px;margin:12px 0;border-radius:16px;background:#eef3ff;font-size:14px;color:#172e60}
.title{font-weight:bold;color:#234cc1;margin:10px 0}
.coach input{background:white;border-radius:10px;padding:10px;margin:10px 0;font-size:14px}
.coach button{font-size:14px;padding:10px;background:#315bff;color:white;border-radius:12px;line-height:1.5}
.coach .option{background:white;color:#213966;margin-top:8px;text-align:left;white-space:pre-wrap}
.coach .chosen{color:#fff;background:#2845bc}
.text,.warning,.caption{line-height:1.65;white-space:pre-wrap;margin:10px 0}
.warning,.caption{color:#9a450c;font-size:13px}
</style>
