import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile(new URL('../../uniapp/utils/sprint.js',import.meta.url),'utf8')
const {daysUntil,sprint}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const today='2026-12-31'
const cards=[{course:'数学',due:today},{course:'数学',due:today},{course:'英语',due:null},{course:'物理',due:'2027-01-02'}]
const plans=[{title:'复盘',progress:20,endDate:today},{title:'已完成',progress:100}]
test('跨年和闰年倒计时，拒绝无效日期',()=>{
  assert.equal(daysUntil(today,'2027-01-02'),2)
  assert.equal(daysUntil('2028-02-28','2028-03-01'),2)
  assert.equal(daysUntil(today,'2027-02-29'),null)
  assert.equal(daysUntil(today,''),null)
})
test('日常复习先做紧急计划，不纳入已掌握错题和已提交任务',()=>{
  const r=sprint(today,'',15,cards,plans,[{choice:0},{choice:null}])
  assert.deepEqual(r.tasks.map(t=>t.kind),['plan','review','practice'])
  assert.equal(r.tasks[2].count,1)
  assert.equal(r.minutes,15)
  assert.equal(r.tasks[1].minutes,0)
})
test('临考优先复习同日集中到期错题，按剩余分钟切分计划',()=>{
  const r=sprint(today,'2027-01-01',15,cards,plans,[])
  assert.deepEqual(r.tasks.map(t=>t.minutes),[10,5])
  assert.equal(r.upcoming.length,0)
  assert.equal(sprint(today,'2027-01-02',30,cards,[],[]).upcoming.length,1)
})
test('空任务不虚构时长，日期过后恢复日常排序',()=>{
  assert.equal(sprint(today,today,30,[],[],[]).minutes,0)
  assert.equal(sprint(today,'2026-12-30',45,cards,plans,[]).tasks[0].kind,'plan')
})
