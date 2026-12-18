<template>
  <view class="study">
    <view v-if="loading" class="state" role="status">正在读取单科成绩…</view>
    <view v-else-if="error" class="state" role="alert"
      >{{ error }}<button @click="load">重试</button></view
    >
    <view v-else-if="subject">
      <view class="hero flight-sky score-card">
        <view class="muted">{{ report.examName }} · {{ report.examDate }}</view>
        <view class="name">{{ subject.course }}</view>
        <view class="row total"
          ><view
            ><text class="number">{{ show(subject.subject) }}</text>
            <text v-if="subject.max"> / {{ subject.max }} 分</text></view
          >
          <view
            v-if="subject.max > 0 && subject.subject != null"
            class="ring"
            :style="{
              background:
                'conic-gradient(#ffb36c ' + rate(subject.subject, subject.max) + '%, #ffffff33 0)',
            }"
          >
            <view>{{ Math.round(rate(subject.subject, subject.max)) }}%<text>得分率</text></view>
          </view>
        </view>
        <view class="row ranks">
          <view>班级排名　{{ show(subject.classRangk) }}</view>
          <view>年级排名　{{ show(subject.gradeRangk) }}</view>
        </view>
      </view>
      <view class="heading">成绩对比</view>
      <view class="sheet">
        <view v-for="line in comparison" :key="line.label" class="comparison">
          <view class="row"
            ><text>{{ line.label }}</text
            ><text>{{ show(line.value) }} 分</text></view
          >
          <view v-if="subject.max" class="track">
            <view class="fill" :style="{ width: rate(line.value, subject.max) + '%' }" />
          </view>
        </view>
        <text v-if="difference !== null" class="difference">{{ difference }}</text>
      </view>
      <view class="heading">切换科目</view>
      <view class="switches">
        <button
          v-for="s in subjects"
          :key="s.courseId"
          :aria-pressed="s.courseId === subjectId"
          :class="{ selected: s.courseId === subjectId }"
          @click="subjectId = s.courseId"
        >
          {{ s.course }}
        </button>
      </view>
      <view class="heading comment">本次考试评语</view>
      <view class="sheet notes">{{ report.proposal || '老师暂未填写评语' }}</view>
    </view>
    <view v-else class="state">未找到这门科目的成绩，请返回考试列表重新选择。</view>
  </view>
</template>
<script>
import { getReport, showValue, scoreRate } from '@/api/scores'
export default {
  data: () => ({ examId: '', subjectId: '', report: { scores: [] }, loading: true, error: '' }),
  computed: {
    subjects() {
      return this.report.scores.filter(s => s.courseId !== 'sum')
    },
    subject() {
      return this.subjects.find(s => s.courseId === this.subjectId)
    },
    comparison() {
      return [
        { label: '个人得分', value: this.subject.subject },
        { label: '年级均分', value: this.subject.average },
      ]
    },
    difference() {
      if (this.subject.subject == null || this.subject.average == null) return null
      const diff = Math.round((this.subject.subject - this.subject.average) * 10) / 10
      return diff === 0
        ? '与年级均分持平'
        : (diff > 0 ? '高于' : '低于') + '年级均分 ' + Math.abs(diff) + ' 分'
    },
  },
  onLoad(options) {
    this.examId = options.examId
    this.subjectId = options.subjectId
    this.load()
  },
  methods: {
    show: showValue,
    rate: scoreRate,
    async load() {
      this.loading = true
      this.error = ''
      try {
        this.report = await getReport(this.examId)
      } catch (e) {
        this.error = e.message
      } finally {
        this.loading = false
      }
    },
  },
}
</script>
<style scoped>
.ranks {
  margin-top: 15px;
  padding-top: 14px;
  border-top: 1px solid #ffffff45;
  font-size: 14px;
  flex-wrap: wrap;
}
.total {
  overflow-wrap: anywhere;
}
.ring {
  width: 74px;
  height: 74px;
  border-radius: 50%;
  padding: 5px;
  box-sizing: border-box;
  flex-shrink: 0;
}
.ring view {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: #2246c7;
  font: bold 18px Arial;
}
.ring text {
  font-weight: 400;
  font-size: 11px;
  margin-top: 2px;
}
.comparison {
  margin-bottom: 16px;
}
.comparison .row text:last-child {
  font-weight: 600;
}
.comparison .track {
  margin: 11px 0;
  height: 10px;
}
.comparison:nth-child(2) .fill {
  background: linear-gradient(90deg, #ffb25c, #ff792d);
}
.difference {
  display: block;
  padding: 9px 12px;
  border-radius: 12px;
  background: var(--soft);
  font-size: 14px;
  font-weight: 600;
  color: var(--blue);
}
.switches {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}
.switches button {
  background: white;
  border: 1px solid #d6dff5;
  padding: 0 17px;
  overflow-wrap: anywhere;
}
.switches .selected {
  color: white;
  background: var(--blue);
  border-color: var(--blue);
  font-weight: 600;
}
.study .comment::before {
  background: var(--orange);
}
</style>
