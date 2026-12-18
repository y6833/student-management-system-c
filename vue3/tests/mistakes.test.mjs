import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile(new URL('../../uniapp/utils/mistakes.js',import.meta.url),'utf8')
const {review,bookKey,dueCount,lostSubjects,practiceCard}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))

test('跨年复习，正确后隔两天、七天，三次后掌握',()=>{
  const first=review({level:0},true,new Date(2026,11,31))
  assert.equal(first.due,'2027-01-02')
  const second=review(first,true,new Date(2027,0,2))
  assert.equal(second.due,'2027-01-09')
  const done=review(second,true,new Date(2027,0,9))
  assert.equal(done.due,null)
  assert.equal(dueCount([first,second,done],'2027-01-08'),1)
  assert.equal(dueCount([first,second,done],'2027-01-09'),2)
  assert.deepEqual(review(done,false,new Date(2027,0,9)),{level:0,due:'2027-01-10'})
})
test('仅带入实际失分科目，保留零分，按得分率排序',()=>{
  const subjects=[90,null,100,0].map(own=>({own,subject:own,max:100}))
  assert.deepEqual(lostSubjects(subjects).map(s=>s.own),[0,90])
})
test('独立服务器和学生账号分开存储，重新登录仍可读取',()=>{
  const key=(base,roleId,token='a')=>bookKey(base,{roleId,token})
  assert.notEqual(key('a',1),key('b',1))
  assert.notEqual(key('a',1),key('a',2))
  assert.equal(key('a',1),key('a',1,'b'))
  assert.throws(()=>key('a',1,''))
})

test('最长随堂练习带入错题本时保留四个选项和完整解析',()=>{
  const task={course:'数学',topic:'函数',question:'题'.repeat(800),options:[...'ABCD'].map(c=>c.repeat(240)),
    choice:0,correct:3,explanation:'解'.repeat(1200)}
  const card=practiceCard(task)
  assert.ok(card.question.startsWith(task.question) && card.question.length<=2000)
  for(const option of task.options)assert.ok(card.question.includes(option))
  assert.ok(card.answer.endsWith(task.explanation) && card.answer.length<=1600)
  assert.match(card.answer,/我选了 A，正确答案 D/)
})
