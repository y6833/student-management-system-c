import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source=await readFile(new URL('../../uniapp/utils/offlineBook.js',import.meta.url),'utf8')
const {cached,enable,disable,queue,display,syncBook,resolveJob}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const db=new Map()
globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
const card={id:'a',course:'数学',question:'函数',level:0,due:'2026-12-19',answer:'解析',reason:'其他'}
const check=()=>{}
test('离线新增编辑合并，未发出的删除取消写入，账号之间隔离',()=>{
  enable('a',[])
  queue('a',card)
  queue('a',{...card,question:'修改'})
  assert.equal(cached('a').jobs.length,1)
  assert.equal(display(cached('a'))[0].question,'修改')
  assert.equal(cached('b'),null)
  assert.throws(()=>disable('a'))
  queue('a',card,true)
  disable('a')
  assert.equal(cached('a'),null)
})
test('服务端已收到提交但响应丢失，重试不重复创建',async()=>{
  enable('lost',[])
  queue('lost',card)
  let saved=0
  const api={list:async()=>saved?[{...card,revision:1}]:[],save:async()=>{saved++;throw Error('网络断开')}}
  await assert.rejects(syncBook('lost',api,check))
  const state=await syncBook('lost',api,check)
  assert.equal(saved,1)
  assert.equal(state.jobs.length,0)
  assert.equal(state.rows[0].revision,1)
})
test('其他设备已修改，不覆盖远端；可保留本机副本，其他题继续同步',async()=>{
  const original={...card,revision:1}
  enable('conflict',[original])
  queue('conflict',{...original,answer:'本机'})
  queue('conflict',{...card,id:'next'})
  const saved=[]
  const state=await syncBook('conflict',{list:async()=>[{...original,revision:2}],save:async c=>saved.push(c.id)},check)
  assert.deepEqual(saved,['next'])
  assert.ok(state.jobs[0].issue)
  const resolved=resolveJob('conflict',state.jobs[0],'copy')
  assert.equal(resolved.jobs[0].card.revision,0)
  assert.equal(display(resolved).length,3)
})
test('提交过程中切换账号立即停止，不清空原队列',async()=>{
  enable('switch',[])
  queue('switch',card)
  let changed=false
  await assert.rejects(syncBook('switch',{list:async()=>[],save:async()=>{changed=true}},()=>{if(changed)throw Error('已退出')}))
  assert.equal(cached('switch').jobs.length,1)
})
test('删除必须匹配版本，远端已删除可安全确认',async()=>{
  const row={...card,revision:2}
  enable('remove',[row])
  queue('remove',row,true)
  const state=await syncBook('remove',{list:async()=>[]},check)
  assert.equal(state.jobs.length,0)
  assert.deepEqual(display(state),[])
})
test('请求期间另一窗口写入，本次结果不覆盖新任务',async()=>{
  enable('tab',[])
  queue('tab',card)
  await assert.rejects(syncBook('tab',{list:async()=>[],save:async()=>queue('tab',{...card,id:'b'})},check))
  assert.equal(cached('tab').jobs.length,2)
})
