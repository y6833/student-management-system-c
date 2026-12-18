const round = n => Math.round(n * 10) / 10
const valid = n => n != null && n !== '' && Number.isFinite(Number(n))
const rate = (score, max) => valid(score) && Number(max)>0 ? round(Number(score)*100/Number(max)) : null
const normal = s => s.status === 'normal' && valid(s.subject) && Number(s.max)>0
const lines = e => e.scores.filter(s => s.courseId !== 'sum')

export function daysEnding(date,count=7) {
  return Array.from({length:count}, (_,i)=>{
    const d = new Date(date.getFullYear(),date.getMonth(),date.getDate()+i-count+1)
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  })
}

export function studyWeek(days, logs) {
  if (!Array.isArray(logs)) return null
  const minutes=days.map(day=>logs.filter(l=>String(l.studyDate).slice(0,10)===day)
    .reduce((sum,l)=>sum+Number(l.studyDuration || 0),0))
  return {minutes,total:minutes.reduce((a,b)=>a+b,0),days:minutes.filter(m=>m>0).length}
}

export function makeReport(history, id, averages) {
  const pos=history.findIndex(e=>e.examId===id)
  if(pos<0) throw Error('未找到这场已发布的考试，请返回成长页重新选择')
  const exam=history[pos]
  const recent=history.slice(pos,pos+6)
  const trend=recent.map(e=>{
    const subjects=lines(e)
    const total=e.scores.find(s=>s.courseId==='sum')
    const complete=subjects.length>0 && subjects.every(normal) && total?.status==='normal'
    const max=subjects.reduce((sum,s)=>sum+Number(s.max),0)
    return {date:e.examDate,rate:complete?rate(total.subject,max):null}
  }).reverse()
  const current=trend[trend.length-1].rate
  const previous=trend[trend.length-2]?.rate
  const delta=current==null || previous==null ? null : round(current-previous)
  const subjects=lines(exam).map(s=>{
    const own=normal(s)?rate(s.subject,s.max):null
    const mean=rate(averages?.find(a=>a.courseId===s.courseId)?.average,s.max)
    return {...s,own,mean,gap:own==null || mean==null?null:round(own-mean)}
  })
  const sorted=subjects.filter(s=>s.own!=null).sort((a,b)=>a.own-b.own)
  const weak=sorted[0], strong=sorted[sorted.length-1]
  const gap=sorted.length>1?round(strong.own-weak.own):null
  const comparison=sorted.filter(s=>s.gap!=null).sort((a,b)=>a.gap-b.gap)[0]
  const focus=comparison?.gap<0?comparison:weak
  const advice=[]
  if(focus){
    const why=focus.gap<0?'低于年级平均得分率 '+Math.abs(focus.gap)+' 个百分点':'本次得分率 '+focus.own+'%'
    advice.push(focus.own===100 ? '各有效科目均为满分。试着用两种方法讲解一道综合题，检查解题思路。'
      : focus.course+why+'。先选一道丢分题，写下错因和正确步骤，两天后不看答案再做一次。')
    if(gap>0 && strong.courseId!==focus.courseId) advice.push(strong.course+'得分率最高。下周选一道同类题限时练习，做完后检查关键步骤。')
  }
  if(sorted.length<subjects.length) advice.push('有科目缺考或待录，请先向老师核对记录，再比较总分。')
  return {exam,trend,current,delta,subjects,gap,strong,weak,advice}
}

export function studyCalendar(now,logs){
  const dates=daysEnding(now,28)
  const period=studyWeek(dates,logs)
  if(!period)return null
  let streak=0,best=0
  const cells=dates.map((date,i)=>{
    const minutes=period.minutes[i]
    streak=minutes>0?streak+1:0
    best=Math.max(streak,best)
    return {date,minutes,level:minutes>=60?3:minutes>=30?2:minutes>0?1:0}
  })
  return {cells,streak,best,active:period.days,week:period.minutes.slice(-7).reduce((a,b)=>a+b,0)}
}

export function goalKey(base,student,kind,course){
  if(!student||!base||!course)return null
  return 'xianxue.goal.v1.'+JSON.stringify([base,student,kind,course])
}

export function goalProgress(rate,goal){
  if(!Number.isInteger(goal)||goal<1||goal>100||!Number.isFinite(rate))return null
  return {progress:Math.min(100,round(rate*100/goal)),gap:Math.max(0,round(goal-rate))}
}
