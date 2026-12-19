<template>
  <view class="study home">
    <view class="row brand-row">
      <view class="wordmark"><image src="/static/flight.svg" mode="aspectFit" />闲学</view>
      <navigator class="avatar inbox-link" url="/pages/inbox/index" aria-label="消息中心">
        <image src="/static/bell.svg" mode="aspectFit"/><text>通知</text>
        <text v-if="unread" class="count">{{ unread>99?'99+':unread }}</text>
      </navigator>
      <navigator url="/pages/group_chat/list" class="avatar" aria-label="班级群聊">
        <image src="/static/message.svg" mode="aspectFit" /><text>班级群聊</text>
      </navigator>
    </view>
    <view class="hero flight-sky">
      <view class="intro">
        <view class="name">你好，{{ student.name || user.name || user.username || '同学' }}</view>
        <view class="muted">{{ profile }}</view>
        <view class="study-tag glass" v-if="student.major">{{ student.major }}</view>
      </view>
      <image class="mascot" src="/static/campus-flight.webp" mode="aspectFit" aria-hidden="true" />
    </view>

    <!-- #ifdef VUE3 -->
    <StudyBrief :revision="revision" />
    <!-- #endif -->
    <navigator class="row review-link" url="/pages/sprint/index"><view class="study-entry">
      <view><image src="/static/study-flag.svg" class="study-icon"/> 考前冲刺</view>
      <text>{{ sprintLabel }}　›</text>
    </view></navigator>
    <navigator class="row review-link" url="/pages/mistakes/index"><view class="study-entry">
      <view><image src="/static/study-review.svg" class="study-icon"/> 智能错题本</view>
      <text>{{reviewDue ? reviewDue+' 道待复习' : '整理与重练'}}　›</text>
    </view></navigator>
    <navigator class="row review-link" url="/pages/practice/index"><view class="study-entry">
      <view><image src="/static/study-practice.svg" class="study-icon"/> 随堂练习</view>
      <text>{{practiceCount ? practiceCount+' 道待作答' : '作答与订正'}}　›</text>
    </view></navigator>
    <view class="row today">
      <view class="info" @click="showToday">
        <view class="today-title"
          >周{{ days[today - 1] }} · {{ semesters[semester - 1]
          }}<text v-if="currentWeek">　 第 {{ currentWeek }} 周</text></view
        >
        <view class="muted">{{ summary }}</view>
      </view>
      <picker mode="date" :value="start || todayDate" @change="setStart">
        <view class="settings"><image class="study-icon" src="/static/study-pin.svg" mode="aspectFit"/> {{ start ? '调整校历' : '设置开学日' }}</view>
      </picker>
    </view>
    <view class="segments">
      <button :class="{ active: tab === 0 }" @click="switchTab(0)" :aria-pressed="tab === 0">
        <image src="/static/score-icon.svg" />考试成绩
      </button>
      <button :class="{ active: tab === 1 }" @click="switchTab(1)" :aria-pressed="tab === 1">
        <image src="/static/calendar-icon.svg" />学期课表
      </button>
    </view>
    <view class="row toolbar">
      <picker
        :range="semesters"
        :value="semester - 1"
        @change="changeSemester"
      >
        <view class="picker">{{ semesters[semester - 1] }} ▾</view>
      </picker>
      <view v-if="tab === 0" class="row types">
        <button
          v-for="(title, i) in types"
          :key="title"
          :aria-pressed="type === i + 1"
          :class="{ chosen: type === i + 1 }"
          @click="switchType(i + 1)"
        >
          {{ title }}
        </button>
      </view>
      <picker
        v-else
        :range="weeks"
        :value="week - 1"
        @change="week = Number($event.detail.value) + 1"
      >
        <view class="picker">{{ weeks[week - 1] }} ▾</view>
      </picker>
    </view>
    <view v-if="loading" class="state" role="status">正在加载…</view>
    <view v-else-if="error" class="state" role="alert"
      >{{ error }}<button @click="load">重新加载</button></view
    >
    <view v-else-if="tab === 0">
      <view v-if="!items.length" class="state">暂无{{ types[type - 1] }}记录</view>
      <navigator v-for="(exam,i) in items" :key="exam.id" class="sheet row" :url="scoreUrl(exam)">
        <view class="calendar" v-if="exam.examDate">
          <text class="day">{{ exam.examDate.slice(8, 10) }}</text>{{
            exam.examDate.slice(0, 7).replace('-', '.')
          }}
        </view>
        <view class="info">
          <view class="title">{{ exam.examName }}</view>
          <view class="muted">{{ exam.scheduleName || types[type - 1] }} <text v-if="i===0" class="study-tag warm">最新</text></view>
        </view>
        <text class="arrow" aria-hidden="true">›</text>
      </navigator>
    </view>
    <view v-else>
      <view class="days">
        <button
          v-for="(d, i) in days"
          :key="d"
          :aria-pressed="day === i + 1"
          :aria-label="'周' + d"
          :class="{ chosen: day === i + 1 }"
          @click="day = i + 1"
        >
          {{ d }}
        </button>
      </view>
      <view v-if="!lessons.length" class="state"
        >第 {{ week }} 周 · 周{{ days[day - 1] }} 没有课程</view
      >
      <view v-else class="lesson-total">周{{ days[day - 1] }} · 共 {{ lessons.length }} 节课</view>
      <view v-for="(lesson, i) in lessons" :key="i" class="sheet row">
        <view class="lesson"
          ><text>第</text><text class="day">{{ lesson.section }}</text
          ><text>节</text></view
        >
        <view class="info">
          <view class="title">{{ lesson.course }}</view>
          <view class="muted"
            >{{ lesson.classroom || '教室待定' }} · {{ lesson.teacher || '教师待定' }}</view
          >
          <view class="muted"
            >{{ lesson.type === 1 ? '考试' : '考查' }} · 第 {{ lesson.weekly.join('、') }} 周</view
          >
        </view>
      </view>
    </view>
  </view>
</template>
<script>
import { getExamListByExamTypeAndSemesterAndReleId } from '@/api/examination'
import { getscheduleWorkListByStudentId } from '@/api/schedule'
import { getStuByRoleId } from '@/api/student'
import { inbox } from '@/api/inbox'
import { defaultBase } from '@/utils/endpoint'
import {reviewBook} from '@/api/mistakes'
import {daysUntil} from '@/utils/sprint'
import {bookKey,readBook,dueCount,day} from '@/utils/mistakes'
import request,{ apiBase, currentUser } from '@/utils/request'

// #ifdef VUE3
import StudyBrief from '@/components/StudyBrief.vue'
// #endif
export default {
  // #ifdef VUE3
  components:{StudyBrief},
  // #endif
  data: () => ({
    sprintLabel:"今日复习安排", practiceCount:0, reviewDue:0, revision:0, unread:0, inboxVersion:0, noticeTimer:null,
    user: {},
    student: {},
    tab: 0,
    semester: 1,
    type: 1,
    week: 1,
    day: new Date().getDay() || 7,
    today: new Date().getDay() || 7,
    todayDate: '',
    currentWeek: null,
    start: '',
    todayCourses: [],
    todayError: false,
    calendarVersion: 0,
    types: ['考试', '测试'],
    semesters: ['第一学期', '第二学期'],
    days: ['一', '二', '三', '四', '五', '六', '日'],
    weeks: Array.from({ length: 20 }, (_, i) => '第 ' + (i + 1) + ' 周'),
    items: [],
    loading: true,
    error: '',
    version: 0,
  }),
  computed: {
    summary() {
      if (!this.start) return '设置开学日期后，自动定位教学周和今日课程'
      if (!this.currentWeek) return '今天不在本学期的 20 个教学周内'
      if (this.todayError) return '课表暂时不可用，点击查看'
      if (this.todayCourses == null) return '正在查看今日课程…'
      if (!this.todayCourses.length) return '今天没有课程安排'
      return this.todayCourses.map(l => '第' + l.section + '节 ' + l.course).join(' · ')
    },
    profile() {
      return (
        [this.student.grade, this.student.classId].filter(Boolean).join(' · ') ||
        '查看课表与考试成绩'
      )
    },
    lessons() {
      return this.items
        .filter(
          item =>
            Number(item.week) === this.day &&
            Array.isArray(item.weekly) &&
            item.weekly.map(Number).includes(this.week)
        )
        .sort((a, b) => a.section - b.section)
    },
  },
  onLoad() {
    this.user = currentUser()
    if (!this.user.token) {
      uni.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.semester = Number(uni.getStorageSync('term-' + (apiBase === defaultBase ? '' : apiBase + '-') + this.user.roleId)) === 2 ? 2 : 1
  },
  async onShow() {
    this.user = currentUser()
    if (!this.user.token) return
    this.practiceCount=0
    const session=this.user.token
    request.get('/student/practice').then(res=>{
      if(session===currentUser().token && Array.isArray(res.data))this.practiceCount=res.data.filter(t=>t.choice==null).length
    }).catch(()=>{})
    this.reviewDue=0
    try {
      this.sprintLabel='今日复习安排'
      const key=bookKey(apiBase,this.user)
      const days=daysUntil(day(),uni.getStorageSync(key+'.sprint')?.target)
      if(days!=null&&days>=0)this.sprintLabel=days?'距目标考试 '+days+' 天':'今天考试'
      if(localStorage.getItem(key+'.cloud')==='1'){
        reviewBook(key).then(rows=>{
          if(key===bookKey(apiBase,currentUser()) && localStorage.getItem(key+'.cloud')==='1')this.reviewDue=dueCount(rows)
        }).catch(()=>{})
      }else this.reviewDue=dueCount(readBook(key))
    } catch { /* The notebook provides storage recovery. */ }
    this.refreshBadge()
    clearInterval(this.noticeTimer)
    this.noticeTimer=setInterval(this.refreshBadge,60000)
    this.revision++
    this.syncWeek()
    this.load()
    try {
      const res = await getStuByRoleId(this.user.roleId)
      if (Number(res.code) === 200) this.student = res.data
    } catch {
      this.student = {}
    }
  },
  onHide(){this.stopBadge()},
  onUnload(){this.stopBadge()},
  onPullDownRefresh() {
    this.refreshBadge()
    this.revision++
    this.syncWeek()
    this.load().finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    stopBadge(){ clearInterval(this.noticeTimer); this.inboxVersion++ },
    async refreshBadge(){
      const version=++this.inboxVersion
      try {
        const result=await inbox()
        if(version===this.inboxVersion) this.unread=result.unread
      } catch { /* Keep the last known count until the next refresh. */ }
    },
    startKey() {
      return 'term-start-' + (apiBase === defaultBase ? '' : apiBase + '-') + this.user.roleId + '-' + this.semester
    },
    setStart(e) {
      uni.setStorageSync(this.startKey(), e.detail.value)
      this.syncWeek()
      this.showToday()
    },
    showToday() {
      this.day = this.today
      this.week = this.currentWeek || 1
      this.switchTab(1)
    },
    async syncWeek() {
      const now = new Date()
      const localDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
      this.todayDate = localDate.toISOString().slice(0, 10)
      this.today = now.getDay() || 7
      this.start = uni.getStorageSync(this.startKey()) || ''
      const start = Date.parse(this.start)
      const monday = start - ((new Date(start).getUTCDay() || 7) - 1) * 86400000
      const n = Math.floor((localDate.getTime() - monday) / 604800000) + 1
      this.currentWeek = n > 0 && n <= 20 && localDate.getTime() >= start ? n : null
      this.week = this.currentWeek || 1
      const v = ++this.calendarVersion
      if (!this.currentWeek) return
      this.todayCourses = null
      this.todayError = false
      try {
        const res = await getscheduleWorkListByStudentId({ semester: this.semester })
        if (v !== this.calendarVersion) return
        if (Number(res.code) !== 200) throw new Error()
        this.todayCourses = res.data
          .filter(
            l =>
              Number(l.week) === this.today &&
              Array.isArray(l.weekly) &&
              l.weekly.map(Number).includes(this.currentWeek)
          )
          .sort((a, b) => a.section - b.section)
      } catch {
        if (v === this.calendarVersion) this.todayError = true
      }
    },
    scoreUrl(exam) {
      return '/pages/scores_student/scores_student?examId=' + encodeURIComponent(exam.id)
    },
    changeSemester(event) {
      this.semester = Number(event.detail.value) + 1
      uni.setStorageSync('term-' + (apiBase === defaultBase ? '' : apiBase + '-') + this.user.roleId, this.semester)
      this.syncWeek()
      this.load()
    },
    switchType(type) {
      this.type = type
      this.load()
    },
    switchTab(tab) {
      if (this.tab === tab) return
      this.tab = tab
      this.load()
    },
    async load() {
      const version = ++this.version
      this.loading = true
      this.error = ''
      this.items = []
      try {
        const params = { semester: this.semester }
        const res =
          this.tab === 0
            ? await getExamListByExamTypeAndSemesterAndReleId({ ...params, examType: this.type })
            : await getscheduleWorkListByStudentId(params)
        if (version !== this.version) return
        if (Number(res.code) !== 200 || !Array.isArray(res.data))
          throw new Error(res.msg || '读取失败，请重试')
        this.items =
          this.tab === 0
            ? res.data.slice().sort((a, b) => (b.examDate || '').localeCompare(a.examDate || ''))
            : res.data
      } catch (e) {
        if (version === this.version) this.error = e.message
      } finally {
        if (version === this.version) this.loading = false
      }
    },
  },
}
</script>

<style scoped>
.home {
  padding-top: calc(14px + var(--status-bar-height, 0px) + env(safe-area-inset-top));
}
.brand-row {
  margin-bottom: 16px;
}
.avatar {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 14px;
  font-weight: 500;
  padding: 5px 10px 5px 6px;
  min-height: 32px;
}
.inbox-link{margin-left:auto}
.inbox-link .count{border-radius:16px;min-width:18px;line-height:18px;padding:0 4px;text-align:center;background:#d95508;color:white;font-size:11px;font-weight:700;box-sizing:border-box}
.avatar image {
  width: 22px;
  height: 22px;
  border-radius: 50%;
}
.home .hero {
  min-height: 106px;
  display: flex;
  align-items: center;
}
.intro {
  position: relative;
  z-index: 1;
  width: 57%;
  overflow-wrap: anywhere;
}
.hero .name {
  font-size: 23px;
}
.mascot {
  position: absolute;
  right: -2%;
  width: 49%;
  height: 95%;
  top: 2%;
}
.segments {
  display: flex;
  padding: 5px;
  background: #e6ecfc;
  border-radius: 16px;
  margin: 21px 0 10px;
}
.segments button {
  flex: 1;
  color: #536383;
  font-size: 16px;
  gap: 7px;
  min-height: 43px;
  padding: 0 6px;
  font-weight: 600;
}
.segments image {
  width: 21px;
  height: 21px;
  filter: grayscale(0.85);
  opacity: 0.8;
}
.segments button.active {
  background: white;
  color: var(--blue);
  box-shadow: 0 3px 10px #254ab117;
}
.segments .active image {
  filter: none;
  opacity: 1;
}
.home .today {
  margin: 15px 0 0;
  padding: 14px 15px;
  border-radius: 16px;
  background: white;
  box-shadow: 0 4px 18px #31468a09;
}
.today-title {
  font-weight: 600;
  font-size: 15px;
  margin-bottom: 4px;
}
.today .muted {
  font-size: 12px;
}
.settings {
  background: #edf2ff;
  border-radius: 10px;
  padding: 10px;
  color: var(--blue);
  font-size: 13px;
  font-weight: 600;
}
.toolbar {
  margin: 10px 2px 14px;
}
.picker {
  font-weight: 600;
  line-height: 44px;
}
.types {
  gap: 1px;
}
.types button,
.days button {
  color: var(--muted);
  min-height: 36px;
  border-radius: 11px;
}
.types button.chosen,
.days button.chosen {
  background: var(--blue);
  box-shadow: 0 4px 9px #264dff1f;
  color: white;
  font-weight: 600;
}
.home .sheet {
  gap: 14px;
  padding: 17px 14px;
}
.calendar,
.lesson {
  background: #eef3ff;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 59px;
  min-height: 59px;
  font-size: 11px;
  font-weight: 500;
  color: #3155d5;
}
.calendar .day,
.lesson .day {
  display: block;
  font: 700 23px/1.2 Arial;
  margin-bottom: 3px;
}
.home navigator.sheet:first-of-type .calendar,
.lesson {
  color: #bb4710;
  background: #fff0e5;
}
.info {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.title {
  font-weight: 600;
  font-size: 16px;
  margin-bottom: 6px;
  line-height: 1.45;
}
.home .arrow {
  color: #7a8cac;
}
.days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
  background: white;
  border-radius: 15px;
  padding: 7px;
  margin-bottom: 18px;
}
.days button {
  padding: 0;
  min-height: 40px;
}
.lesson {
  flex-direction: row;
  gap: 2px;
}
.lesson .day {
  font-size: 20px;
  margin: 0;
}
.lesson-total {
  font-size: 14px;
  color: var(--muted);
  margin-bottom: 12px;
}
@media (max-width: 355px) {
  .home .sheet {
    gap: 10px;
    padding: 14px 12px;
  }
  .title {
    font-size: 15px;
  }
  .segments button {
    font-size: 14px;
  }
  .home .hero {
    padding: 16px;
  }
}
@media(max-width:365px){
  .home .brand-row{gap:5px;white-space:nowrap}
  .home .wordmark{font-size:18px;gap:4px}
  .home .avatar{padding:5px 2px;gap:3px;font-size:12px}
  .home .avatar image{width:18px;height:18px}
}
</style>
<style scoped>
.home .review-link{display:block;background:#fff;margin:12px 0;padding:14px;border-radius:16px;font-weight:700;color:#152e65}
.review-link text{color:#3155bf;font-size:12px;background:#eef3ff;padding:5px 8px;border-radius:9px}
.study-entry{display:flex;align-items:center;justify-content:space-between;gap:4px;width:100%}
.study-entry>view{display:flex;align-items:center;gap:7px}
.review-link .study-icon{padding:6px;border-radius:10px;background:#eef3ff;width:19px;height:19px}
.review-link:first-of-type .study-icon{background:#fff1de}
@media(max-width:355px){.home .review-link{padding:10px;font-size:14px}.review-link text{padding:4px;font-size:11px}}
</style>
