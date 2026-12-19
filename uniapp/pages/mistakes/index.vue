<template>
  <view class="study notebook">
    <view v-if="error" class="sheet">{{error}}<button @click="load(cloud)">重试</button>
      <button v-if="cloud" @click="load(false)">返回本机</button>
    </view>
    <template v-else>
      <view class="banner">
        <view class="row"><view><image class="study-icon" src="/static/study-review.svg" style="filter:brightness(0) invert(1)"/> 复习计划 · {{today.slice(5)}}</view><button v-if="!draft" @click="start">＋ 记错题</button></view>
        <view class="total">{{due}} <text>道待复习</text></view>
        <view class="track"><view :style="{width:percent+'%'}"/></view>
        <view>已掌握 {{mastered}} / {{cards.length}} 道　·　{{percent}}%</view>
      </view>
      <view v-if="!draft" class="chips">
        <button :class="{chosen:!cloud}" @click="load(false)">本机</button>
        <button :class="{chosen:cloud}" @click="load(true)">云端</button>
        <button v-if="cloud && !offline" @click="load(true)">刷新</button>
        <button v-if="cloud && remaining && !jobs.length" @click="askImport">导入本机 {{remaining}} 题</button>
      </view>
      <view v-if="cloud && !draft" class="sync-panel">
        <view class="row">
          <strong><image class="study-icon" src="/static/study-cloud.svg"/> {{offline?'离线同步':'离线复习'}}</strong>
          <button :disabled="busy" @click="toggleOffline">{{offline?'关闭并清除缓存':'开启离线保存'}}</button>
        </view>
        <view v-if="offline" class="row sync-info">
          <view><text class="tag">{{busy?'同步中':jobs.length?jobs.length+' 条待同步':syncError?'本机缓存':'已同步'}}</text>
            <view class="note">{{syncError || ('上次读取 '+syncTime)}}</view>
          </view>
          <button :disabled="busy" @click="refreshOffline">立即同步</button>
        </view>
        <view v-for="j in issues" :key="j.card.id" class="conflict">
          <strong>{{j.issue}} · {{j.remove?'删除':'修改'}}未同步</strong>
          <view>{{j.card.course}} · {{j.card.question}}</view>
          <view class="chips">
            <button @click="resolve(j,false)">以云端为准</button>
            <button v-if="!j.remove" @click="resolve(j,true)">另存为新题</button>
          </view>
        </view>
      </view>
      <view class="note">{{cloud?'云端 · 题目与照片仅本人可见。同班多人标记的知识点用于教师统计。':'本机 · 清除数据会丢失记录。切到云端后可手动导入。'}}</view>
      <view v-if="draft" class="sheet form">
        <view class="row"><strong>{{draft.id?'编辑错题':'记录错题'}}</strong><button @click="draft=null;reconnect()">取消</button></view>
        <view v-if="draft.exam" class="note">{{draft.exam}}</view>
        <picker v-if="options.length" :range="options" range-key="course" :value="selected" @change="selected=Number($event.detail.value)">
          <view class="field">{{options[selected].course}}　本科共失 {{loss}} 分　▾</view>
        </picker>
        <input v-else v-model="draft.course" maxlength="40" placeholder="科目，如数学"/>
        <input v-model="draft.topic" maxlength="60" placeholder="知识点，如一元二次方程（选填）"/>
        <view class="chips"><button @click="photo(true)">拍照录题</button><button @click="photo(false)">从相册选</button>
          <button v-if="draft.photo" @click="draft.photo=''">移除照片</button>
        </view>
        <image v-if="draft.photo" class="snapshot" mode="widthFix" :src="draft.photo"/>
        <textarea v-model="draft.question" maxlength="2000" placeholder="题目或题号，如第 12 题，求函数的极值"/>
        <MistakeCoach :card="draft" :course="options.length?options[selected].course:draft.course" @apply="applyCoach"/>
        <view class="chips"><button v-for="r in reasons" :key="r" :class="{chosen:draft.reason===r}" @click="draft.reason=r">{{r}}</button></view>
        <textarea v-model="draft.answer" maxlength="1600" placeholder="写下错因、正确步骤和答案，复习时再揭晓"/>
        <view class="note">保存后从今天开始复习。编辑会重置本题进度。</view>
        <button class="primary" @click="save">保存错题</button>
      </view>
      <template v-else>
        <StudySearch :query="query" placeholder="搜索题干、知识点、学科或错因" @change="search"/>
        <view class="chips">
          <button v-for="(tab,i) in tabs" :key="tab" :class="{chosen:filter===i}" @click="filter=i;open=''">{{tab}}</button>
          <picker :range="courses" :value="courses.indexOf(course)" @change="course=courses[$event.detail.value];open=''"><view>{{course}} ▾</view></picker>
        </view>
        <view v-if="weak.length && !query.trim() && filter!==2" class="sheet">
          <strong><image class="study-icon" src="/static/study-star.svg"/> 优先复习的知识点</strong>
          <view v-for="item in weak" :key="item.key" class="row focus" role="button" tabindex="0" @keydown.enter="focusTopic(item)" @click="focusTopic(item)">
            <text>{{item.name}}</text><text class="status">{{item.count}} 道未掌握 ›</text>
          </view>
        </view>
        <view class="note">先独立作答，再自评。连续答对 3 次即掌握，答错次日重练。</view>
        <view v-if="!visible.length" class="sheet">{{!cards.length?'还没有错题。点击上方「记错题」，或从个人学情报告带入失分科目。':query.trim()?'当前筛选下没有匹配的错题。':filter===1?'当前没有到期的题目。':'当前筛选下暂无记录。'}}</view>
        <view class="sheet card" v-for="c in visible" :key="c.id">
          <view class="row"><text class="tag">{{[c.course,c.reason,c.topic].filter(Boolean).join(' · ')}}</text><text class="status"><image class="study-icon" :src="c.due?'/static/study-time.svg':'/static/study-check.svg'"/> {{!c.due?'已掌握':c.due<=today?'待复习':c.due+' 复习'}}</text></view>
          <view class="note">{{c.exam || '自主练习'}}　·　连续答对 {{c.level}} 次</view>
          <view class="question">{{c.question}}</view>
          <image v-if="c.photo || photos[c.id]" class="snapshot" mode="widthFix" :src="c.photo || photos[c.id]" @click="preview(c)"/>
          <button v-else-if="c.hasPhoto" @click="showPhoto(c)">查看题图</button>
          <view v-if="open===c.id">
            <view class="answer">{{c.answer}}</view>
            <view class="row"><button @click="grade(c,false)">没答对 · 明天再练</button>
              <button v-if="c.due && c.due<=today" class="primary" @click="grade(c,true)">{{['答对 · 2 天后','答对 · 7 天后','答对 · 已掌握'][c.level]}}</button>
              <button v-else @click="open=''">收起解析</button>
            </view>
          </view>
          <view v-else class="row"><button @click="edit(c)">编辑</button><button @click="remove(c)">删除</button><button class="primary" @click="open=c.id">查看解析</button></view>
        </view>
      </template>
    </template>
  </view>
</template>
<script>
import {cached,display,enable,disable,queue,syncBook,resolveJob} from '@/utils/offlineBook'
import {cloudBook,cloudPhoto,putCard,deleteCard,pickPhoto} from '@/api/mistakes'
import request,{apiBase,currentUser} from '@/utils/request'
import {day,review,readBook,bookKey,lostSubjects,dueCount,practiceCard} from '@/utils/mistakes'
import {makeReport} from '@/utils/studyReport'
import MistakeCoach from '@/components/MistakeCoach.vue'
import StudySearch from '@/components/StudySearch.vue'
import {matches} from '@/utils/studyFilter'
export default {
  components:{MistakeCoach,StudySearch},
  data:()=>({offline:false,jobs:[],syncTime:'',syncError:'',query:'',cloud:false,busy:false,photos:{},remaining:0,keyName:'',error:'',today:day(),cards:[],draft:null,options:[],selected:0,open:'',
    reasons:['概念不清','审题遗漏','计算失误','思路受阻','其他'],tabs:['全部','待复习','已掌握'],filter:0,course:'全部科目'}),
  computed:{
    issues(){return this.jobs.filter(j=>j.issue)},
    weak(){
      const topics=new Map()
      for(const card of this.cards){
        if(!card.due || !card.topic || (this.course!=='全部科目' && card.course!==this.course))continue
        const key=JSON.stringify([card.course,card.topic])
        const item=topics.get(key)||{key,course:card.course,topic:card.topic,name:card.course+' · '+card.topic,count:0}
        item.count++
        topics.set(key,item)
      }
      return [...topics.values()].sort((a,b)=>b.count-a.count).slice(0,3)
    },
    courses(){return ['全部科目',...new Set(this.cards.map(c=>c.course))]},
    loss(){const s=this.options[this.selected];return Number((s.max-s.subject).toFixed(2))},
    due(){return dueCount(this.cards,this.today)},
    mastered(){return this.cards.filter(c=>!c.due).length},
    percent(){return this.cards.length?Math.round(this.mastered*100/this.cards.length):0},
    visible(){return this.cards.filter(c=>matches(this.query,c.course,c.topic,c.question,c.reason) && (this.course==='全部科目'||c.course===this.course) &&
      (!this.filter || (this.filter===1 ? c.due && c.due<=this.today : !c.due)))
      .sort((a,b)=>(a.due||'z').localeCompare(b.due||'z'))}
  },
  async onLoad(query){await this.load();if(this.error)return; if(query.review){
      this.filter=1
      const subject=this.courses.find(c=>encodeURIComponent(c)===query.review || c===query.review)
      if(subject)this.course=subject
    }else if(query.practice)this.fromPractice(query.practice);else if(query.examId)this.fromReport(query)},
  onShow(){
    this.today=day()
    if(typeof window!=='undefined')window.addEventListener('online',this.reconnect)
    if(this.keyName)this.reconnect()
  },
  onHide(){if(typeof window!=='undefined')window.removeEventListener('online',this.reconnect)},
  onUnload(){if(typeof window!=='undefined')window.removeEventListener('online',this.reconnect)},
  methods:{
    reconnect(){
      if(this.cloud && this.offline && !this.busy && !this.draft)this.refreshOffline()
    },
    showCache(state){
      this.cards=display(state)
      this.jobs=state.jobs
      this.syncTime=new Date(state.stamp).toLocaleString()
    },
    async sync(){
      this.syncError=''
      try{
        if(typeof navigator!=='undefined' && navigator.onLine===false)throw Object.assign(Error(),{offline:true})
        const state=await syncBook(this.keyName,{list:cloudBook,save:putCard,delete:deleteCard},()=>this.checkAccount())
        this.showCache(state)
        this.photos={}
      }catch(e){
        this.checkAccount()
        const state=cached(this.keyName)
        if(!state)throw e
        this.showCache(state)
        this.syncError=e.offline?'网络不可用，恢复后自动重试':e.message
      }
    },
    async refreshOffline(){
      if(this.busy)return
      this.busy=true
      try{
        this.checkAccount()
        await this.sync()
        this.remaining=this.missing().length
        if(!this.courses.includes(this.course))this.course='全部科目'
      }catch(e){this.error=e.message}
      finally{this.busy=false}
    },
    toggleOffline(){
      if(this.jobs.length)return this.warn(Error('请先处理待同步记录'))
      const off=this.offline
      uni.showModal({title:off?'清除本机离线缓存？':'开启离线保存？',content:off?'仅清除当前账号的云端缓存，保留本机错题本和云端原件。':'此设备将保留题目、解析、进度及待上传照片，退出登录后仍会保留。仅在私人设备开启。已有云端照片需联网查看。',success:r=>{
        if(!r.confirm||this.busy)return
        try{
          this.checkAccount()
          if(off){disable(this.keyName);this.offline=false;this.load(true)}
          else{this.showCache(enable(this.keyName,this.cards));this.offline=true;this.refreshOffline()}
        }catch(e){this.warn(e)}
      }})
    },
    resolve(job,copy){
      uni.showModal({title:copy?'另存为新题？':'放弃本机待同步操作？',content:copy?'保留云端原件，使用本机内容新建一题。未缓存的云端图片不会复制。':'放弃这条本机修改或删除操作，保留云端当前状态。',success:r=>{
        if(!r.confirm||this.busy)return
        try{
          this.checkAccount()
          this.showCache(resolveJob(this.keyName,job,copy?String(Date.now())+Math.random().toString(36).slice(2):null))
          this.refreshOffline()
        }catch(e){this.warn(e)}
      }})
    },
    search(value){this.query=value;this.open=''},
    focusTopic(item){this.filter=0;this.course=item.course;this.search(item.topic)},
    warn(e){uni.showToast({title:e.message || '操作失败，请重试',icon:'none'})},
    checkAccount(){
      if(this.keyName!==bookKey(apiBase,currentUser()))throw Error('账号已切换，请重新进入')
    },
    missing(){
      const ids=new Set(this.cards.map(c=>c.id))
      return readBook(this.keyName).filter(c=>!ids.has(c.id))
    },
    async load(mode){
      if(this.busy)return
      this.busy=true
      uni.showLoading({title:'读取中',mask:true})
      this.error=''
      this.open=''
      this.photos={}
      this.course='全部科目'
      this.query=''
      this.filter=0
      try{
        this.keyName=bookKey(apiBase,currentUser())
        this.cloud=mode ?? (localStorage.getItem(this.keyName+'.cloud')==='1')
        this.offline=this.cloud && !!cached(this.keyName)
        this.jobs=[]
        if(this.offline)await this.sync()
        else this.cards=this.cloud ? await cloudBook() : readBook(this.keyName)
        this.checkAccount()
        this.remaining=this.cloud ? this.missing().length : 0
        localStorage.setItem(this.keyName+'.cloud',this.cloud?'1':'0')
      }catch(e){this.error=this.cloud?'云端读取失败，请检查网络和后端版本。':'无法读取本机记录，请检查登录和存储空间。'}
      finally{this.busy=false;uni.hideLoading()}
    },
    askImport(){
      uni.showModal({title:'导入到当前账号？',content:'将上传本机尚未导入的题目、照片与进度。保留本机原件，不覆盖云端同一记录。',success:r=>{
        if(r.confirm)this.importCards()
      }})
    },
    async importCards(){
      if(this.busy || !this.cloud)return
      this.busy=true
      uni.showLoading({title:'导入中',mask:true})
      let failure
      try{
        for(const card of this.missing()){
          this.checkAccount()
          await putCard(card)
        }
      }catch(e){failure=e}
      finally{uni.hideLoading();this.busy=false;await this.load(true)}
      if(failure)this.warn(failure)
    },
    photo(camera){
      const draft=this.draft
      pickPhoto(camera,image=>{
        if(this.draft===draft)this.draft={...draft,photo:image}
      },()=>this.warn(Error('请选择 20 MB 以内的 JPG、PNG 或 WebP 图片')))
    },
    preview(c){uni.previewImage({urls:[c.photo || this.photos[c.id]]})},
    async showPhoto(c){
      try{
        this.checkAccount()
        const image=await cloudPhoto(c.id)
        this.checkAccount()
        if(this.cloud && this.cards.includes(c))this.photos={...this.photos,[c.id]:image}
      }catch(e){this.warn(e)}
    },
    applyCoach({question,topic,analysis}){
      this.draft={...this.draft,question,topic,answer:analysis}
    },
    async fromPractice(id){
      try{
        const res=await request.get('/student/practice')
        const t=res.data?.find(row=>row.id===id && row.choice!=null)
        if(!t)throw Error('练习不可用，请返回重试')
        if(this.draft)return
        this.edit(practiceCard(t))
      }catch(e){this.warn(e)}
    },
    async fromReport(query){
      this.start()
      const draft=this.draft
      try{
        const res=await request.get('/user/score/growth',{params:{quiz:query.quiz==='1'}})
        const report=makeReport(res.data,query.examId)
        const options=lostSubjects(report.subjects)
        if(!options.length)throw Error()
        if(this.draft!==draft || draft.course)return
        this.options=options
        draft.exam=report.exam.examName
        draft.examId=report.exam.examId
      }catch{uni.showToast({title:'无法带入成绩，请手动填写',icon:'none'})}
    },
    start(){this.edit({topic:'',photo:'',course:'',question:'',answer:'',reason:'其他'})},
    async edit(c){
      if(this.busy)return
      if(c.hasPhoto && !c.photo && !this.photos[c.id]){
        await this.showPhoto(c)
        if(!this.photos[c.id])return
      }
      this.options=[]
      this.selected=0
      this.draft={...c,photo:c.photo||this.photos[c.id]||''}
      uni.pageScrollTo({scrollTop:0,duration:0})
    },
    async commit(change,card,remove=false){
      if(this.busy)return false
      if(this.cloud && this.offline){
        try{
          this.checkAccount()
          this.showCache(queue(this.keyName,card,remove))
          this.open=''
        }catch(e){this.warn(e);return false}
        await this.refreshOffline()
        return true
      }
      if(this.cloud){
        this.busy=true
        uni.showLoading({title:'保存中',mask:true})
        try{
          this.checkAccount()
          if(remove)await deleteCard(card)
          else await putCard(card)
        }catch(e){uni.hideLoading();this.warn(e);return false}
        finally{this.busy=false}
        uni.hideLoading()
        await this.load(true)
        return true
      }
      try{
        if(bookKey(apiBase,currentUser())!==this.keyName)throw Error()
        const next=change(readBook(this.keyName))
        localStorage.setItem(this.keyName,JSON.stringify(next))
        this.cards=next
        this.open=''
        if(!this.courses.includes(this.course))this.course='全部科目'
        return true
      }catch{uni.showToast({title:'未保存，请检查账号和存储空间',icon:'none'});return false}
    },
    async save(){
      const c={...this.draft,level:0,due:day()}
      if(this.options.length)c.course=this.options[this.selected].course
      c.topic=(c.topic||'').trim()
      if(c.photo && !c.question.trim())c.question='看图解题'
      for(const field of ['course','question','answer']){
        c[field]=c[field].trim()
        if(!c[field])return uni.showToast({title:'请填写科目、题目和解析',icon:'none'})
      }
      if(!c.id)c.id=String(Date.now())+Math.random().toString(36).slice(2)
      c.hasPhoto=!!c.photo
      if(await this.commit(rows=>[c,...rows.filter(x=>x.id!==c.id)],c)){
        this.draft=null
        this.today=day()
        this.course='全部科目'
        this.query=''
        this.filter=0
      }
    },
    grade(c,correct){
      this.today=day()
      this.commit(rows=>rows.map(x=>x.id===c.id && (!correct || x.due && x.due<=this.today)?review(x,correct):x),review(c,correct))
    },
    remove(c){
      uni.showModal({title:'删除这道错题？',content:'题目和复习记录将一起删除。',success:r=>{
        if(r.confirm)this.commit(rows=>rows.filter(x=>x.id!==c.id),c,true)
      }})
    }
  }
}
</script>
<style scoped>
.snapshot{display:block;width:100%;border-radius:12px;margin:10px 0}
.focus{margin-top:12px;gap:10px}
.notebook{font-size:14px;color:#182f62;overflow-wrap:anywhere}
.banner{padding:20px;border-radius:22px;color:white;background:radial-gradient(circle at 95% 130%,#649bff,transparent 54%),linear-gradient(115deg,#10295c,#355cff);font-size:13px}
.total{font-weight:800;font-size:42px}
.total text{font-size:16px}
.track{background:#ffffff38;border-radius:6px;overflow:hidden;margin:10px 0;height:6px}
.track view{background:#ffac56;height:100%}
.note{font-size:12px;line-height:1.65;color:#586b8c;margin:10px 0}
.notebook button,.chips picker{margin:0;background:#eaf0ff;color:#234497;font-size:13px;font-weight:600;padding:0 12px;line-height:38px;border-radius:12px}
.notebook button::after{border:0}
.notebook .primary,.chips .chosen{background:#315bff;color:white}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
.chips picker{max-width:100%}
.notebook .sheet{margin-bottom:14px;padding:16px}
.form input,.form textarea,.field,.answer{box-sizing:border-box;background:#f2f5fc;border-radius:12px;padding:12px;width:100%;margin:12px 0;font-size:14px;line-height:1.6}
.form input{height:46px}
.form textarea{height:108px}
.question,.answer{white-space:pre-wrap;line-height:1.7;margin-bottom:16px}
.question{font-size:16px;font-weight:700}
.tag{color:#244fc2;background:#edf3ff;padding:5px 9px;border-radius:8px;font-size:12px}
.status{color:#ac4700;font-size:12px;flex-shrink:0}
.card .row{flex-wrap:wrap;gap:6px}
.banner .row button{white-space:nowrap;flex-shrink:0}
@media(max-width:355px){.banner .row{font-size:12px;gap:4px}.banner .row button{font-size:12px;padding:0 8px}}
.sync-panel{padding:12px 14px;background:#fff;border-radius:16px;margin-bottom:10px}
.sync-panel .row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.sync-info{border-top:1px solid #e0e8ff;padding-top:12px;margin-top:10px}
.sync-info .note{margin:6px 0 0}
.conflict{font-size:13px;line-height:1.7;background:#fff3e5;color:#8b3909;padding:10px;margin-top:12px;border-radius:10px}
.conflict .chips{margin-bottom:0}
</style>
