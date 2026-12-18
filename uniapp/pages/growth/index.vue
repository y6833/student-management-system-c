<template>
  <view class="study growth">
    <view class="row toolbar">
      <view class="row kinds">
        <button v-for="(t, i) in kinds" :key="t" :class="{ active: type === i }" @click="change(i)">
          {{ t }}
        </button>
      </view>
      <picker
        v-if="history.length"
        :range="choices"
        range-key="name"
        :value="choice"
        @change="choose"
      >
        <view class="picker">{{ choices[choice].name }} ▾</view>
      </picker>
    </view>
    <view v-if="loading" class="state">正在读取成长记录…</view>
    <view v-else-if="error" class="state">{{ error }}<button @click="load">重试</button></view>
    <view v-else-if="!points.length" class="state">还没有已发布的{{ kinds[type] }}成绩</view>
    <template v-else>
      <view class="hero score-card flight-sky">
        <view class="row"
          ><text>{{ current.examName }}</text
          ><text class="date">{{ current.examDate }}</text></view
        >
        <view class="muted hero-sub">{{ choices[choice].name }}得分率</view>
        <view class="row"
          ><view class="number">{{ current.rate == null ? '—' : current.rate + '%' }}</view>
          <view v-if="difference !== null" class="change">{{
            difference === 0
              ? '与上次持平'
              : (difference > 0 ? '↑ ' : '↓ ') + Math.abs(difference) + ' 个百分点'
          }}</view>
        </view>
        <view class="ranks"
          >班级排名 {{ current.score.classRangk || '—' }}　 年级排名
          {{ current.score.gradeRangk || '—' }}</view
        >
      </view>
      <view class="goal">
        <view class="row">
          <view><image class="study-icon" src="/static/study-flag.svg"/> {{choices[choice].name}}目标</view>
          <button @click="editGoal">{{goal?'调整目标':'设置目标'}}</button>
        </view>
        <view v-if="editing" class="editor">
          <input type="number" maxlength="3" placeholder="目标得分率 1–100" v-model="draftGoal"/>
          <text>%</text><button @click="saveGoal">保存</button><button @click="editing=false">取消</button>
        </view>
        <view v-if="goal" class="muted">目标得分率 {{goal}}% · {{!progress?'本场暂无有效成绩':progress.gap?'距目标还差 '+progress.gap+' 个百分点':'本场已达标'}}</view>
        <view v-if="progress" class="meter"><view :style="{width:progress.progress+'%'}"/></view>
        <view v-if="editing" class="muted">按考试类型与学科保存在本机。留空保存可清除。</view>
      </view>
      <navigator class="report-link" :url="'/pages/study_report/index?examId='+encodeURIComponent(current.examId)+'&quiz='+type">
        <image class="study-icon" src="/static/study-graph.svg" mode="aspectFit"/> 个人学情报告
        <text>查看与导出 PDF　›</text>
      </navigator>
      <view v-if="current.score.status==='incomplete'" class="muted">本场存在缺考或待录科目，暂不计算总分得分率。</view>
      <view class="heading"><image class="study-icon" src="/static/study-graph.svg" mode="aspectFit"/> 得分率趋势</view>
      <view class="sheet">
        <view class="row muted"
          ><text>近 {{ points.length }} 场 · 由早到晚</text><text>点柱形切换考试</text></view
        >
        <scroll-view scroll-x class="timeline" :scroll-left="scroll">
          <view class="bars" :style="{ minWidth: points.length * 58 + 'px' }">
            <button
              v-for="(e, i) in points"
              :key="e.examId"
              :class="{ selected: index === i }"
              :aria-label="e.examName + ' ' + e.examDate"
              :aria-pressed="index === i"
              @click="index = i"
            >
              <text>{{ e.rate == null ? '—' : e.rate + '%' }}</text><view class="bar"
                ><view class="ink" :style="{ height: Math.min(100, e.rate || 0) + '%' }" /></view
              ><text>{{ e.examDate.slice(5) }}</text>
            </button>
          </view>
        </scroll-view>
        <view v-if="points.length === 1" class="muted">有第二次成绩后，可以查看变化幅度。</view>
      </view>
      <view class="row"
        ><view class="heading"><image class="study-icon" src="/static/study-book.svg" mode="aspectFit"/> 各科表现</view>
        <navigator :url="url(current)" class="accent">查看成绩单 ›</navigator></view
      >
      <view class="sheet">
        <view v-for="s in current.lines" :key="s.courseId" class="subject">
          <view class="row"
            ><view>{{ s.course }} <text v-if="s.subject!=null && s.max>0" class="study-tag" :class="{warm:s.subject/s.max<0.6}">{{ Math.round(percent(s)) }}%</text></view
            ><text>{{ s.status==='absent'?'缺考':s.subject==null?'待录':s.subject+' / '+s.max }}</text></view
          >
          <view class="track"><view class="fill" :style="{ width: percent(s) + '%' }" /></view>
        </view>
      </view>
      <view class="heading"><image class="study-icon" src="/static/study-star.svg" mode="aspectFit"/> 教师评语</view>
      <view class="sheet notes">{{ current.proposal || '本场暂未填写评语' }}</view>
      <view class="heading"><image class="study-icon" src="/static/study-time.svg" mode="aspectFit"/> 历史成绩</view>
      <navigator v-for="p in latest" :key="p.examId" class="sheet row" :url="url(p)">
        <view
          ><view>{{ p.examName }}</view
          ><text class="muted">{{ p.examDate }}</text></view
        >
        <text class="accent">{{ p.score.subject }} 分 ›</text>
      </navigator>
      <view class="muted"
        >统计本年级和专业近期最多 12
        场同类考试的已发布成绩。总分得分率按当次各科满分合计计算。</view
      >
    </template>
  </view>
</template>
<script>
import request,{apiBase,currentUser} from '@/utils/request'
import {goalKey,goalProgress} from '@/utils/studyReport'
import { scoreRate } from '@/api/scores'
export default {
  data: () => ({
    type: 0,
    kinds: ['考试', '测试'],
    history: [],
    choice: 0,
    index: 0,
    scroll: 0,
    loading: true,
    error: '',
    version: 0,
    goal:null,draftGoal:'',editing:false,
  }),
  computed: {
    progress(){return goalProgress(this.current?.rate,this.goal)},
    choices() {
      const choices = new Map([['sum', '总分']])
      this.history.forEach(e => e.scores.forEach(s => choices.set(s.courseId, s.course)))
      return Array.from(choices, ([id, name]) => ({ id, name }))
    },
    points() {
      const id = this.choices[this.choice]?.id || 'sum'
      return this.history
        .map(e => {
          const score = e.scores.find(s => s.courseId === id)
          if (!score || score.subject == null) return null
          const lines = e.scores.filter(s => s.courseId !== 'sum')
          const max =
            id === 'sum'
              ? lines.length && lines.every(s => s.max > 0 && s.subject != null)
                ? lines.reduce((a, s) => a + Number(s.max), 0)
                : 0
              : score.max
          return {
            ...e,
            lines,
            score,
            rate: max > 0 ? Math.round((score.subject * 1000) / max) / 10 : null,
          }
        })
        .filter(Boolean)
        .reverse()
    },
    latest() {
      return this.points.slice().reverse()
    },
    current() {
      return this.points[this.index] || this.latest[0]
    },
    difference() {
      const last = this.points[this.index - 1]
      return !last || last.rate == null || this.current.rate == null
        ? null
        : Math.round((this.current.rate - last.rate) * 10) / 10
    },
  },
  onShow() {
    this.load()
  },
  onPullDownRefresh() {
    this.load().finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    percent(s) {
      return scoreRate(s.subject, s.max)
    },
    url(e) {
      return '/pages/scores_student/scores_student?examId=' + encodeURIComponent(e.examId)
    },
    choose(e) {
      this.choice = Number(e.detail.value)
      this.selectLast()
    },
    change(i) {
      if (this.type !== i) {
        this.type = i
        this.load()
      }
    },
    keyForGoal(){return goalKey(apiBase,currentUser().roleId,this.type,this.choices[this.choice]?.id)},
    editGoal(){this.draftGoal=this.goal?String(this.goal):'';this.editing=true},
    saveGoal(){
      const key=this.keyForGoal()
      if(!key)return
      const value=String(this.draftGoal).trim()
      if(value&&!/^(100|[1-9][0-9]?)$/.test(value))return uni.showToast({title:'请输入 1 至 100 的整数',icon:'none'})
      try{
        if(value)localStorage.setItem(key,value)
        else localStorage.removeItem(key)
        this.goal=Number(value)||null
        this.editing=false
      }catch{uni.showToast({title:'本机存储不可用',icon:'none'})}
    },
    selectLast() {
      this.editing=false
      this.goal=null
      try{
        const key=this.keyForGoal()
        const value=key&&Number(localStorage.getItem(key))
        if(goalProgress(0,value))this.goal=value
      }catch{ /* Reading goals must not block the score view. */ }
      this.index = Math.max(0, this.points.length - 1)
      this.scroll = 0
      this.$nextTick(() => {
        this.scroll = this.points.length * 58
      })
    },
    async load() {
      const v = ++this.version
      this.error = ''
      this.loading = true
      this.history = []
      this.choice = 0
      try {
        const res = await request.get('/user/score/growth', { params: { quiz: this.type === 1 } })
        if (v !== this.version) return
        if (Number(res.code) !== 200 || !Array.isArray(res.data))
          throw new Error(res.msg || '读取失败')
        this.history = res.data
        this.selectLast()
      } catch (e) {
        if (v === this.version) this.error = e.message || '读取失败'
      } finally {
        if (v === this.version) this.loading = false
      }
    },
  },
}
</script>
<style scoped>
.goal{padding:13px 16px;border-radius:16px;margin-top:12px;background:white;font-size:14px;font-weight:bold}
.goal button{margin:0;padding:0 10px;background:#eaf0ff;color:#284de0;font-size:12px;line-height:30px;border-radius:12px}
.goal .muted{font-size:12px;margin-top:8px;font-weight:400}
.editor{display:flex;align-items:center;gap:6px;margin-top:10px}
.editor input{min-width:0;flex:1;border-bottom:1px solid #dce5fa}
.meter{margin-top:10px;background:#edf2ff;height:6px;border-radius:8px;overflow:hidden}
.meter view{background:linear-gradient(90deg,#ff8c33,#ffb362);height:100%}
.study .heading::before{display:none}
.study .heading .study-icon{width:21px;height:21px}
.toolbar {
  margin-bottom: 16px;
}
.kinds {
  background: #e9efff;
  border-radius: 14px;
  padding: 4px;
}
.kinds button {
  min-height: 36px;
  padding: 0 15px;
  font-weight: 600;
  color: var(--muted);
}
.kinds .active {
  background: white;
  color: var(--blue);
  box-shadow: 0 4px 10px #193b7312;
}
.picker {
  font-weight: 600;
  color: var(--blue);
  max-width: 38vw;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.date {
  font-size: 13px;
  flex-shrink: 0;
}
.hero-sub {
  margin-top: 20px;
}
.growth .number {
  font-size: 38px;
}
.change {
  background: #ffffff24;
  border-radius: 10px;
  font-size: 13px;
  padding: 7px;
}
.ranks {
  border-top: 1px solid #ffffff44;
  margin-top: 13px;
  padding-top: 13px;
  font-size: 14px;
}
.bars {
  display: flex;
  justify-content: space-around;
  gap: 2px;
  margin-top: 14px;
}
.bars button {
  flex: 1;
  flex-direction: column;
  padding: 0;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
  font-weight: 600;
}
.bar {
  position: relative;
  width: 23px;
  height: 96px;
  border-radius: 7px;
  background: #eaf0ff;
  overflow: hidden;
}
.ink {
  position: absolute;
  bottom: 0;
  width: 100%;
  border-radius: 7px;
  background: linear-gradient(#3864ff, #a4c0ff);
}
.selected .ink {
  background: linear-gradient(#ff6a1d, #ffc37b);
}
.bars .selected {
  color: #b74708;
}
.growth .accent {
  font-size: 14px;
  flex-shrink: 0;
}
.subject:last-child .track {
  margin-bottom: 0;
}
.report-link{display:flex;gap:7px;align-items:center;font-weight:600;font-size:15px;background:#fff;padding:15px;border:1px solid #dce5ff;border-radius:15px;margin:12px 0;color:#19335f}
.report-link text,.report-link uni-text{margin-left:auto;font-size:12px;color:#3058ef}
</style>
