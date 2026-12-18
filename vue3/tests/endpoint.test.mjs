import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const source = await readFile(new URL('../../uniapp/utils/endpoint.js',import.meta.url),'utf8')
const values = new Map()
globalThis.location = {hostname:'app.xianxue.invalid', origin:'http://app.xianxue.invalid', replace(url){this.next=url}}
globalThis.localStorage = {
  getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k)
}
const {normalizeBase,activeBase,switchBase} = await import('data:text/javascript,'+encodeURIComponent(source))

test('接受局域网简写或 HTTPS，拒绝公网明文及带凭据的地址',()=>{
  assert.equal(normalizeBase(' 10.0.0.8 '),'http://10.0.0.8:9001/sms')
  assert.equal(normalizeBase('172.31.1.2:8080/sms/'),'http://172.31.1.2:8080/sms')
  assert.equal(normalizeBase('school.example'),'https://school.example/sms')
  for(const value of ['http://172.32.0.1','http://example.org','http://192.168.1.999','https://a:b@example.org','10.0.0.1:65536','https://school.example/sms?token=x','file:///abc'])
    assert.throws(()=>normalizeBase(value))
})
test('仅有效切换清除旧登录态，刷新后仍使用新地址',()=>{
  localStorage.setItem('user','old')
  assert.throws(()=>switchBase('http://example.org/sms'))
  assert.equal(localStorage.getItem('user'),'old')
  const base=normalizeBase('192.168.1.33')
  switchBase(base)
  assert.equal(activeBase(),base)
  assert.equal(localStorage.getItem('user'),undefined)
  assert.match(location.next,/#\/pages\/login\/login$/)
})
