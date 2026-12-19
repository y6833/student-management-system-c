import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const src=await readFile(new URL('../../uniapp/utils/studyFilter.js',import.meta.url),'utf8')
const {matches,practiceList}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
test('空格组合跨字段搜索，忽略大小写与空字段',()=>{
  assert.ok(matches(' 数学  ab ','数学',null,'AB 线段'))
  assert.ok(!matches('数学 BC','数学','AB 线段'))
  assert.ok(matches(' ',undefined))
})
test('答错题排除未提交，选项 A 也算已提交，最新答案置顶且保留原顺序',()=>{
  const tasks=[{id:1,choice:null},{id:2,choice:0,correct:1,question:'几何'},{id:3,choice:0,correct:0}]
  assert.deepEqual(practiceList(tasks,0,'').map(t=>t.id),[1])
  assert.deepEqual(practiceList(tasks,1,'',3).map(t=>t.id),[3,2])
  assert.deepEqual(practiceList(tasks,2,'几何').map(t=>t.id),[2])
  assert.deepEqual(tasks.map(t=>t.id),[1,2,3])
})
