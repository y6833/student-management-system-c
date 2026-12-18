<template>
  <view class="study">
    <view v-if="loading" class="state" role="status">正在读取成绩…</view>
    <view v-else-if="error" class="state" role="alert"
      >{{ error }}<button @click="load">重试</button></view
    >
    <view v-else>
      <view class="hero flight-sky score-card">
        <view class="row meta"
          ><text>{{ report.examDate }}</text
          ><text class="badge">成绩单</text></view
        >
        <view class="name">{{ report.examName }}</view>
        <view v-if="total" class="row summary">
          <view
            ><view class="muted">总分</view
            ><view class="number">{{ show(total.subject) }}</view></view
          >
          <view
            ><view class="muted">班级排名</view
            ><view class="rank">{{ show(total.classRangk) }}</view></view
          >
          <view
            ><view class="muted">年级排名</view
            ><view class="rank">{{ show(total.gradeRangk) }}</view></view
          >
        </view>
      </view>
      <view v-if="!report.scores.length" class="state">暂无可查看的成绩</view>
      <template v-else>
        <view class="row subjects">
          <view class="heading">各科成绩</view>
          <text class="muted">点击科目查看详情</text>
        </view>
        <navigator
          v-for="item in subjects"
          :key="item.courseId"
          class="sheet"
          :url="detailUrl(item)"
        >
          <view class="row">
            <text class="course">{{ item.course }}</text><text v-if="item.status==='absent'||item.subject==null" class="study-tag warm">{{ item.status==='absent'?'缺考':'待录' }}</text><text v-else-if="item.average!=null" class="study-tag" :class="{warm:item.subject<item.average}">{{ item.subject>=item.average?'达到年级均分':'低于年级均分' }}</text>
            <view class="value"
              ><text class="points">{{ show(item.subject) }}</text
              ><text v-if="item.max" class="muted"> / {{ item.max }}</text
              ><text class="arrow">›</text></view
            >
          </view>
          <view v-if="item.max" class="track">
            <view class="fill" :style="{ width: rate(item.subject, item.max) + '%' }" />
            <view
              v-if="item.average != null"
              class="marker"
              :style="{ left: rate(item.average, item.max) + '%' }"
            />
          </view>
          <view class="row muted">
            <text>班排 {{ show(item.classRangk) }}</text>
            <text>年排 {{ show(item.gradeRangk) }}</text>
            <text :class="{ average: item.average != null && item.max > 0 }"
              >年级均分 {{ show(item.average) }}</text
            >
          </view>
        </navigator>
        <view class="heading comment">教师评语</view>
        <view class="sheet notes">{{ report.proposal || '老师暂未填写评语' }}</view>
      </template>
    </view>
  </view>
</template>
<script>
import { getReport, showValue, scoreRate } from '@/api/scores'
export default {
  data: () => ({ examId: '', loading: true, error: '', report: { scores: [] } }),
  computed: {
    total() {
      return this.report.scores.find(s => s.courseId === 'sum')
    },
    subjects() {
      return this.report.scores.filter(s => s.courseId !== 'sum')
    },
  },
  onLoad(options) {
    this.examId = options.examId
    this.load()
  },
  methods: {
    show: showValue,
    rate: scoreRate,
    detailUrl(item) {
      return (
        '/pages/exam_details/exam_details?examId=' +
        encodeURIComponent(this.examId) +
        '&subjectId=' +
        encodeURIComponent(item.courseId)
      )
    },
    async load() {
      this.error = ''
      this.loading = true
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
.meta {
  color: white;
  font-size: 13px;
}
.badge {
  color: white;
  border-radius: 9px;
  padding: 4px 10px;
  background: #ffffff28;
}
.hero .name {
  margin-top: 10px;
  font-size: 21px;
}
.summary {
  margin-top: 19px;
  padding-top: 17px;
  border-top: 1px solid #ffffff40;
}
.summary > view {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.summary > view:first-child {
  flex: 1.25;
}
.summary .number {
  font-size: clamp(30px, 10vw, 42px);
}
.rank {
  font: 700 27px/1.3 Arial;
}
.rank,
.summary .number {
  min-height: 48px;
  display: flex;
  align-items: center;
}
.subjects .muted {
  margin-top: 9px;
}
.course {
  font-weight: 600;
  font-size: 17px;
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.value {
  display: flex;
  gap: 6px;
  align-items: baseline;
}
.points {
  font: 700 24px/1.2 Arial;
  color: var(--blue);
}
.marker {
  position: absolute;
  top: -4px;
  width: 4px;
  height: 17px;
  transform: translateX(-50%);
  background: var(--orange);
  border-radius: 3px;
  box-shadow: 0 0 0 1px #fff;
}
.average {
  display: flex;
  align-items: center;
  gap: 6px;
}
.average::before {
  content: '';
  width: 3px;
  height: 11px;
  border-radius: 2px;
  background: var(--orange);
}
.study .comment::before {
  background: var(--orange);
}
</style>
