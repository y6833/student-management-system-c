<template>
  <view class="brief">
    <view class="cards">
      <button @click="learning"><image class="study-icon" src="/static/study-todo.svg" mode="aspectFit"/><text>待完成计划</text><view>{{ snapshot?.pending?.length ?? '—' }} <small>项</small></view></button>
      <button @click="learning"><image class="study-icon" src="/static/study-time.svg" mode="aspectFit"/><text>近 7 天学习</text><view>{{ snapshot?.minutes ?? '—' }} <small>分钟</small></view></button>
      <button @click="growth"><image class="study-icon" src="/static/study-graph.svg" mode="aspectFit"/><text>最近得分率</text><view>{{ snapshot?.rate==null?'—':snapshot.rate+'%' }}</view></button>
    </view>
    <button class="next" v-if="next" @click="learning">
      <view class="label"><image class="study-icon" src="/static/study-flag.svg" mode="aspectFit"/> 下一项计划 <text class="study-tag" :class="{warm:snapshot?.overdue}">{{ snapshot?.overdue ? '已逾期' : '进行中' }} · {{ next.progress }}%</text></view>
      <view class="task">{{ next.title }}　›</view>
      <view class="track"><view :style="{width:next.progress+'%'}"/></view>
    </button>
    <view v-if="calendar" class="calendar">
      <button class="summary" @click="expanded=!expanded" :aria-expanded="expanded">
        <image class="study-icon" src="/static/calendar-icon.svg"/> 学习日历
        <text>近 28 天打卡 {{calendar.active}} 天 {{expanded?'收起':'展开'}}</text>
      </button>
      <view v-if="expanded">
        <view class="badges"><text>连续 {{calendar.streak}} 天</text><text>近四周最长 {{calendar.best}} 天</text>
          <text v-if="calendar.best>=7">🏅 一周坚持</text></view>
        <view class="days">
          <button v-for="cell in calendar.cells" :key="cell.date" :class="['level'+cell.level,{selected:cell.date===selected.date}]"
            :aria-label="cell.date+' 学习 '+cell.minutes+' 分钟'" @click="picked=cell.date">{{Number(cell.date.slice(-2))}}</button>
        </view>
        <view class="caption">{{selected.date}} · {{selected.minutes}} 分钟</view>
        <view class="caption">按学习日志自动打卡，蓝色越深表示学习时间越长。</view>
      </view>
    </view>
    <button v-if="snapshot?.failed" class="retry" @click="refresh">部分数据未加载，点击重试</button>
  </view>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {studySnapshot} from '@/study'
const props=defineProps<{revision:number}>()
const snapshot=ref<Awaited<ReturnType<typeof studySnapshot>>>()
const next=computed(()=>snapshot.value?.pending?.[0])
const expanded=ref(false),picked=ref('')
const calendar=computed(()=>snapshot.value?.calendar)
const selected=computed(()=>calendar.value?.cells.find(c=>c.date===picked.value) ?? calendar.value?.cells.at(-1))
let sequence=0
async function refresh(){
  const version=++sequence
  const data=await studySnapshot()
  if(version===sequence)snapshot.value=data
}
watch(()=>props.revision,()=>{if(props.revision)refresh()},{immediate:true})
function learning(){uni.switchTab({url:'/pages/learning_center/index'})}
function growth(){uni.switchTab({url:'/pages/growth/index'})}
</script>
<style scoped>
.brief{margin-top:14px}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.brief .cards button,.brief .next{display:block;background:white;border-radius:16px;width:100%;padding:13px 4px;line-height:1.4}
.cards text{font-size:12px;color:#536888}
.cards view{font-weight:bold;font-size:22px;color:#234aeb;margin-top:5px}
.cards small{font-size:11px;font-weight:500}
.cards button:first-child view{color:#c6540a}
.brief .cards .study-icon{display:block;margin:0 auto 4px;width:20px;height:20px}
.brief .next{margin-top:10px;padding:13px 16px;text-align:left}
.label{display:flex;align-items:center;gap:6px}.label .study-tag{margin-left:auto}
.label,.retry{font-size:12px;color:#355ae9}
.task{font-size:15px;color:#172954;font-weight:bold;margin:5px 0 9px}
.brief .track{height:5px;background:#e3eaff;border-radius:8px;overflow:hidden}
.track view{height:5px;background:linear-gradient(90deg,#ff7933,#ffb464)}
.calendar{background:white;border-radius:16px;padding:12px;margin-top:10px}
.calendar .summary{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:bold;background:transparent;line-height:2;color:#172954;padding:0}
.summary text{margin-left:auto;color:#3459e0;font-size:12px}
.badges,.days{display:flex;gap:5px;margin:10px 0;flex-wrap:wrap}
.badges text{background:#fff1e4;color:#a44404;border-radius:20px;font-size:11px;padding:4px 7px}
.days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
.days button{font-size:12px;color:#627498;width:100%;line-height:34px;padding:0;border-radius:9px;background:#f1f5fd}
.days .level1{background:#d9e4ff;color:#173a9a}.days .level2{background:#6181ec;color:white}.days .level3{background:#264cdb;color:white}
.days .selected{box-shadow:inset 0 0 0 2px #ff8a32}
.caption{font-size:12px;line-height:1.7;color:#536888}
</style>
