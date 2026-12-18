import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile(new URL('../../uniapp/utils/studyReport.js',import.meta.url),'utf8')
const {makeReport,studyWeek,daysEnding,studyCalendar,goalKey,goalProgress}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const exam=(examId,a,b)=>({examId,scores:[
  {courseId:'sum',subject:a+b,status:'normal'},
  {courseId:'a',course:'数学',subject:a,max:150,status:'normal'},
  {courseId:'b',course:'英语',subject:b,max:100,status:b==null?'absent':'normal'}
]})
test('按满分加权，保留零分，年级均分按同科标准化',()=>{
  const r=makeReport([exam('x',120,0),exam('y',90,60)],'x',[{courseId:'a',average:90},{courseId:'b',average:80}])
  assert.equal(r.current,48)
  assert.equal(r.delta,-12)
  assert.equal(r.gap,80)
  assert.equal(r.weak.own,0)
  assert.equal(r.strong.gap,20)
  assert.match(r.advice[0],/英语/)
})
test('历史报告不引用后续考试，缺考留空，不跨缺失记录比较',()=>{
  const list=[exam('new',150,100),exam('mid',120,null),exam('old',75,50)]
  const r=makeReport(list,'mid')
  assert.deepEqual(r.trend.map(p=>p.rate),[50,null])
  assert.equal(r.gap,null)
  assert.equal(makeReport(list,'new').delta,null)
  assert.throws(()=>makeReport(list,'gone'))
})
test('跨年度七日打卡按天合并，接口失败和零分钟区分展示',()=>{
  const days=daysEnding(new Date(2026,0,2))
  assert.equal(days[0],'2025-12-27')
  const week=studyWeek(days,[15,25].map(studyDuration=>({studyDuration,studyDate:days[0]})))
  assert.equal(week.total,40)
  assert.equal(week.days,1)
  assert.equal(studyWeek(days,[]).total,0)
  assert.equal(studyWeek(days,null),null)
})
test('学习日历跨年且同日合并，连续打卡遇空白中断，周时长只取最近七天',()=>{
  const now=new Date(2027,0,2)
  const logs=['2026-12-20','2026-12-21','2027-01-02','2027-01-02'].map(studyDate=>({studyDate,studyDuration:30}))
  const c=studyCalendar(now,logs)
  assert.deepEqual([c.cells.length,c.active,c.streak,c.best,c.week,c.cells.at(-1).level],[28,3,1,2,60,3])
  assert.equal(studyCalendar(now,null),null)
})
test('目标区分学校、账号、类型与学科，缺考不计进度，达标后封顶',()=>{
  const key=goalKey('a','01',0,'sum')
  for(const other of [['b','01',0,'sum'],['a','02',0,'sum'],['a','01',1,'sum'],['a','01',0,'math']])assert.notEqual(key,goalKey(...other))
  assert.equal(goalProgress(null,90),null)
  assert.equal(goalProgress(90,0),null)
  assert.deepEqual(goalProgress(89.5,90),{gap:.5,progress:99.4})
  assert.deepEqual(goalProgress(95,90),{gap:0,progress:100})
})
