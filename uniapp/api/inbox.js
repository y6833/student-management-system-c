import request from '@/utils/request'

export async function inbox() {
  const res = await request.get('/student/notifications')
  if (Number(res.code)!==200) throw Error(res.msg)
  return res.data
}

export async function markRead(keys) {
  const res = await request.post('/student/notifications/read',keys)
  if (Number(res.code)!==200) throw Error(res.msg)
}
