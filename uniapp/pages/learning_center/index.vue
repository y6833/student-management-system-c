<template>
  <view class="center-page">
    <!-- 顶部分段 -->
    <view class="tabs">
      <button :class="{ active: tab === 2 }" @click="switchTab(2)"><image class="study-icon" src="/static/study-todo.svg" mode="aspectFit"/> 我的计划</button>
      <button :class="{ active: tab === 0 }" @click="switchTab(0)"><image class="study-icon" src="/static/study-book.svg" mode="aspectFit"/> 学习资源</button>
      <button :class="{ active: tab === 1 }" @click="switchTab(1)"><image class="study-icon" src="/static/study-check.svg" mode="aspectFit"/> 学习打卡</button>
    </view>

    <view v-if="tab === 2">
      <view class="plan-hero">
        <text>学习计划 · 已完成 {{ finished }} / {{ plans.length }} 项</text>
        <view class="plan-title">{{ plans.length ? (finished === plans.length ? '全部完成，记得复盘' : '还有 '+(plans.length-finished)+' 项进行中') : '我的学习安排' }}</view>
        <view class="rail"><view :style="{width:(plans.length ? finished*100/plans.length : 0)+'%'}"/></view>
      </view>
      <view v-if="planLoading" class="state">正在读取学习计划…</view>
      <button v-else-if="planError" class="state" @click="loadPlans">读取失败，点击重试</button>
      <view v-else-if="!plans.length" class="state">老师还没有布置学习计划</view>
      <view v-for="p in plans" :key="p.id" class="card">
        <view class="card-top"><text class="tag">{{ p.subject || '综合' }}</text><view class="study-tag" :class="{warm:overdue(p)}"><image class="study-icon" :src="p.progress===100?'/static/study-check.svg':overdue(p)?'/static/study-flag.svg':'/static/study-time.svg'"/>{{ p.progress===100?'已完成':overdue(p)?'已逾期':'进行中' }}</view></view>
        <view class="plan-title">{{ p.title }}</view>
        <view class="card-desc">{{ p.targetGoal }}</view>
        <view v-if="p.endDate" class="meta"><image class="study-icon" src="/static/study-pin.svg" mode="aspectFit"/> 截止 {{ shortDate(p.endDate) }}</view>
        <view class="card-bottom">
          <text>完成进度 {{ p.draft }}%</text>
          <button size="mini" class="finish" :disabled="saving" @click="p.draft=100">设为完成</button>
        </view>
        <slider :value="p.draft" :min="0" :max="100" activeColor="#365aff" :block-size="18" @change="p.draft=Number($event.detail.value)" />
        <button v-if="p.draft!==p.progress" class="checkin-btn" :disabled="saving" @click="saveProgress(p)">保存进度</button>
      </view>
    </view>
    <!-- Tab 1：学习资源 -->
    <view v-if="tab === 0" class="tab-panel">
      <view class="search-bar">
        <input
          v-model="keyword"
          class="search-input"
          placeholder="搜索资料标题或知识点"
          confirm-type="search"
          @confirm="loadResources"
        />
        <button class="search-btn" @click="loadResources">搜索</button>
      </view>

      <view v-if="loadingRes" class="state">正在加载学习资源…</view>
      <view v-else-if="!resources.length" class="state">暂无匹配的学习资源</view>
      <view v-else>
        <view v-for="r in resources" :key="r.id" class="card">
          <view class="card-top">
            <text class="card-title">{{ r.title || r.name || '未命名资料' }}</text>
            <text class="tag">{{ ({document:'文档',video:'视频',link:'链接'})[r.resourceType] || r.resourceType || '资料' }}</text>
          </view>
          <view v-if="r.description" class="card-desc">{{ r.description }}</view>
          <view class="card-bottom">
            <text class="meta">{{ r.subjectId || '通用' }} · 难度 {{ r.difficultyLevel || 1 }}</text>
            <view class="ops">
              <text class="op-link" @click="toggleFav(r)"><image class="study-icon" src="/static/study-star.svg" mode="aspectFit"/> {{ favSet[r.id] ? '已收藏' : '收藏' }}</text>
              <text v-if="r.url" class="op-link primary" @click="openResource(r)">打开学习</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- Tab 2：学习打卡与效率 -->
    <view v-if="tab === 1" class="tab-panel">
      <view class="stats-row">
        <view class="stat-box">
          <text class="stat-num">{{ totalMinutes }}</text>
          <text class="stat-label">近7天学习(分钟)</text>
        </view>
        <view class="stat-box">
          <text class="stat-num">{{ avgFocus }}</text>
          <text class="stat-label">平均专注度</text>
        </view>
        <view class="stat-box">
          <text class="stat-num">{{ logs.length }}</text>
          <text class="stat-label">打卡次数</text>
        </view>
      </view>

      <view class="card">
        <view class="card-title"><image class="study-icon" src="/static/study-graph.svg" mode="aspectFit"/> 每日学习时长 · 分钟</view>
        <view class="week">
          <view v-for="d in week" :key="d.day"><text>{{ d.minutes }}</text><view class="column" :style="{height:d.height+'px'}"/><text>{{ d.day }}</text></view>
        </view>
      </view>
      <!-- 快速打卡 -->
      <view class="card">
        <view class="card-title" style="margin-bottom: 10px">今日学习打卡</view>
        <view class="form-row">
          <text class="label">学科</text>
          <picker :range="subjects" :value="subIndex" @change="e => (subIndex = Number(e.detail.value))">
            <view class="picker-val">{{ subjects[subIndex] }} ▾</view>
          </picker>
        </view>
        <view class="form-row">
          <text class="label">学习时长（分钟）</text>
          <input v-model.number="form.studyDuration" type="number" class="num-input" />
        </view>
        <view class="form-row">
          <text class="label">专注度评分（1-100）</text>
          <input v-model.number="form.focusScore" type="number" class="num-input" />
        </view>
        <view class="form-row">
          <text class="label">学习小结</text>
          <input v-model="form.notes" class="text-input" placeholder="记录今天攻克的知识点" />
        </view>
        <button class="checkin-btn" :disabled="submitting" @click="submitCheckin">
          {{ submitting ? '提交中…' : '提交学习打卡' }}
        </button>
      </view>

      <view v-if="loadingLogs" class="state">正在加载打卡记录…</view>
      <view v-else-if="!logs.length" class="state">近 7 天暂无学习打卡记录</view>
      <view v-else>
        <view v-for="(item, idx) in logs" :key="item.id || idx" class="card log-card">
          <view class="card-top">
            <text class="card-title">{{ item.subjectId || '综合学习' }}</text>
            <text class="tag">{{ item.studyDuration || 0 }} 分钟</text>
          </view>
          <view class="card-bottom">
            <text class="meta">专注度：{{ item.focusScore || '-' }}</text>
            <text class="meta">{{ shortDate(item.studyDate || item.createTime) }}</text>
          </view>
          <view v-if="item.notes" class="card-desc">{{ item.notes }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { currentUser } from '@/utils/request'
import {
  getPlans,updateProgress,
  getLearningResources,
  favoriteResource,
  unfavoriteResource,
  getEfficiencyByDateRange,
  recordLearningEfficiency
} from '@/api/learning'

export default {
  data() {
    return {
      tab: 2, plans: [],planLoading:true,planError:false,saving:false,
      user: currentUser(),
      keyword: '',
      resources: [],
      loadingRes: true,
      favSet: {},
      logs: [],
      loadingLogs: false,
      submitting: false,
      subjects: ['数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理'],
      subIndex: 0,
      form: {
        studyDuration: 45,
        focusScore: 85,
        notes: ''
      }
    }
  },
  computed: {
    finished(){ return this.plans.filter(p=>p.progress===100).length },
    week(){
      const days=Array.from({length:7},(_,i)=>{
        const date=new Date()
        date.setDate(date.getDate()-6+i)
        const key=this.formatYmd(date)
        return {day:key.slice(5),minutes:this.logs.filter(item=>this.shortDate(item.studyDate)===key).reduce((sum,r)=>sum+Number(r.studyDuration),0)}
      })
      const max=Math.max(1,...days.map(d=>d.minutes))
      return days.map(d=>({...d,height:d.minutes?Math.max(3,d.minutes/max*82):0}))
    },
    studentId() {
      return String(this.user.roleId || this.user.username || '')
    },
    totalMinutes() {
      return this.logs.reduce((sum, item) => sum + Number(item.studyDuration || 0), 0)
    },
    avgFocus() {
      if (!this.logs.length) return 0
      const total = this.logs.reduce((sum, item) => sum + Number(item.focusScore || 0), 0)
      return Math.round(total / this.logs.length)
    }
  },
  onShow() {
    this.user=currentUser()
    this.focusId=uni.getStorageSync('inbox-plan')
    uni.removeStorageSync('inbox-plan')
    if(this.focusId) this.tab=2
    this.loadPlans()
    this.loadResources()
    this.loadLogs()
  },
  methods: {
    overdue(p){return p.progress<100 && p.endDate && this.shortDate(p.endDate)<this.formatYmd(new Date())},
    async loadPlans(){
      this.planLoading=true
      this.planError=false
      this.plans=[]
      try{
        const res=await getPlans()
        if(Number(res.code)!==200)throw new Error(res.msg)
        this.plans=res.data.map(p=>({...p,draft:p.progress}))
        if(this.focusId){
          const i=this.plans.findIndex(p=>String(p.id)===String(this.focusId))
          if(i>=0) this.plans.unshift(this.plans.splice(i,1)[0])
          this.focusId=null
          uni.pageScrollTo({scrollTop:0,duration:0})
        }
      }catch(e){this.planError=true}
      finally{this.planLoading=false}
    },
    async saveProgress(p){
      if(this.saving)return
      this.saving=true
      const value=p.draft
      try{
        const res=await updateProgress(p.id,value,p.progress)
        if(Number(res.code)===409)await this.loadPlans()
        if(Number(res.code)!==200)throw new Error(res.msg || '保存失败')
        p.progress=value
        uni.showToast({title:'进度已同步',icon:'none'})
      }catch(e){uni.showToast({title:e.message,icon:'none'})}
      finally{this.saving=false}
    },
    switchTab(i) {
      this.tab = i
    },
    async loadResources() {
      this.loadingRes = true
      try {
        const res = await getLearningResources({ keyword: this.keyword || undefined })
        if (Number(res.code) === 200) {
          this.resources = Array.isArray(res.data) ? res.data : []
          this.favSet=Object.fromEntries(this.resources.map(r=>[r.id,Boolean(Number(r.favorited))]))
        }
      } catch (e) {
        uni.showToast({ title: '加载资源失败', icon: 'none' })
      } finally {
        this.loadingRes = false
      }
    },
    async toggleFav(r) {
      if (!this.studentId) return
      const isFav = Boolean(this.favSet[r.id])
      try {
        const res = isFav
          ? await unfavoriteResource(this.studentId, r.id)
          : await favoriteResource({ studentId: this.studentId, resourceId: r.id })
        if (Number(res.code) === 200) {
          this.favSet={...this.favSet,[r.id]:!isFav}
          uni.showToast({ title: isFav ? '已取消收藏' : '已收藏', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '操作失败', icon: 'none' })
      }
    },
    openResource(r) {
      if (r.url && typeof window !== 'undefined') {
        window.open(r.url, '_blank')
      }
    },
    formatYmd(d) {
      const pad = n => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    },
    async loadLogs() {
      this.loadingLogs = true
      try {
        const end = new Date()
        const start = new Date(Date.now() - 6 * 24 * 3600 * 1000)
        const res = await getEfficiencyByDateRange({
          startDate: this.formatYmd(start),
          endDate: this.formatYmd(end)
        })
        if (Number(res.code) === 200) {
          this.logs = Array.isArray(res.data) ? res.data : []
        }
      } catch (e) {
        // ignore if empty
      } finally {
        this.loadingLogs = false
      }
    },
    async submitCheckin() {
      if (!this.form.studyDuration || this.form.studyDuration <= 0) {
        uni.showToast({ title: '请填写有效学习时长', icon: 'none' })
        return
      }
      this.submitting = true
      try {
        const payload = {
          studentId: this.studentId,
          subjectId: this.subjects[this.subIndex],
          studyDate: this.formatYmd(new Date()),
          studyDuration: Number(this.form.studyDuration),
          focusScore: Math.min(100, Math.max(1, Number(this.form.focusScore || 80))),
          notes: this.form.notes.trim()
        }
        const res = await recordLearningEfficiency(payload)
        if (Number(res.code) === 200) {
          uni.showToast({ title: '打卡成功！', icon: 'none' })
          this.form.notes = ''
          this.loadLogs()
        } else {
          uni.showToast({ title: res.message || '打卡失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '提交失败', icon: 'none' })
      } finally {
        this.submitting = false
      }
    },
    shortDate(d) {
      return d ? String(d).slice(0, 10) : ''
    }
  }
}
</script>

<style scoped>
.plan-hero{padding:20px;border-radius:20px;background:linear-gradient(125deg,#182e76,#3965ff);color:white;margin-bottom:16px;font-size:14px}
.plan-title{font-size:19px;font-weight:bold;margin:10px 0}
.rail{height:7px;background:#ffffff38;border-radius:12px;overflow:hidden}
.rail view{height:100%;background:#ff973d}
.finish{color:#3456dc;background:#edf2ff;margin:0;font-size:12px}
.week{display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px;font-size:11px;color:#526483}
.week>view{display:flex;flex-direction:column;align-items:center;gap:6px}
.column{width:17px;border-radius:6px 6px 0 0;background:linear-gradient(#70adff,#3458fc)}
.week>view:last-child .column{background:#ff843a}
.tabs button{padding:0 3px}
.tabs button::after{border:0}

.center-page {
  min-height: calc(100vh - var(--window-top) - var(--window-bottom));box-sizing:border-box;
  background: #f5f7fe;
  padding: 14px;
  box-sizing: border-box;
}
.tabs {
  display: flex;
  background: #e6ecfc;
  padding: 4px;
  border-radius: 14px;
  margin-bottom: 14px;
}
.tabs button {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  color: #536383;
  background: transparent;
  border: 0;
  border-radius: 11px;
  height: 40px;
  line-height: 40px;
}
.tabs button.active {
  background: #fff;
  color: #315bff;
  box-shadow: 0 3px 10px rgba(37, 74, 177, 0.1);
}
.search-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
.search-input {
  flex: 1;
  height: 38px;
  background: #fff;
  border-radius: 12px;
  padding: 0 12px;
  font-size: 14px;
}
.search-btn {
  margin: 0;
  height: 38px;
  line-height: 38px;
  padding: 0 16px;
  background: #315bff;
  color: #fff;
  font-size: 14px;
  border-radius: 12px;
  border: 0;
}
.stats-row {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}
.stat-box {
  flex: 1;
  background: #fff;
  border-radius: 14px;
  padding: 12px 8px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(34, 58, 122, 0.05);
}
.stat-num {
  display: block;
  font-size: 20px;
  font-weight: 700;
  color: #315bff;
}
.stat-label {
  display: block;
  font-size: 11px;
  color: #7c8ba8;
  margin-top: 4px;
}
.card {
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 10px;
  box-shadow: 0 4px 14px rgba(34, 58, 122, 0.05);
}
.card-top,
.card-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2d4d;
}
.tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 8px;
  background: #eef3ff;
  color: #315bff;
}
.card-desc {
  font-size: 13px;
  color: #64748b;
  margin-top: 6px;
  line-height: 1.5;
}
.card-bottom {
  margin-top: 10px;
}
.meta {
  font-size: 12px;
  color: #8c9ab5;
}
.ops {
  display: flex;
  gap: 12px;
}
.op-link {
  font-size: 12px;
  color: #64748b;
}
.op-link.primary {
  color: #315bff;
  font-weight: 600;
}
.form-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f1f5f9;
}
.label {
  font-size: 13px;
  color: #475569;
}
.picker-val,
.num-input,
.text-input {
  font-size: 14px;
  color: #1f2d4d;
  text-align: right;
}
.num-input {
  width: 90px;
}
.text-input {
  width: 190px;
}
.checkin-btn {
  margin-top: 12px;
  background: #315bff;
  color: #fff;
  border-radius: 12px;
  font-size: 14px;
  border: 0;
}
.state {
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  padding: 36px 12px;
}
</style>
