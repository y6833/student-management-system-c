import request, { apiBase, currentUser } from '@/utils/request'

export function getMyGroups() {
  return request.get('/chat/groups')
}

export function getGroupDetail(groupId) {
  return request.get(`/chat/groups/${groupId}`)
}

export function getGroupMessages(groupId, params = {}) {
  return request.get(`/chat/groups/${groupId}/messages`, { params })
}

export function sendGroupMessage(groupId, payload) {
  const body = typeof payload === 'string' ? { msgType: 'text', content: payload } : payload
  return request.post(`/chat/groups/${groupId}/messages`, body)
}

export function uploadChatFile(filePath) {
  return new Promise((resolve, reject) => {
    const user = currentUser()
    uni.uploadFile({
      url: `${apiBase}/file/upload`,
      filePath,
      name: 'file',
      header: user && user.token ? { token: user.token } : {},
      success: res => {
        try {
          resolve(typeof res.data === 'string' ? JSON.parse(res.data) : res.data)
        } catch (e) {
          reject(e)
        }
      },
      fail: reject
    })
  })
}

export function recallGroupMessage(groupId, messageId) {
  return request.post(`/chat/groups/${groupId}/messages/${messageId}/recall`)
}

export function markGroupRead(groupId, lastMessageId) {
  return request.post(`/chat/groups/${groupId}/read`, { lastMessageId })
}

export function buildChatWsUrl(token) {
  const origin = apiBase.replace(/\/sms\/?$/, '').replace(/^http/, 'ws')
  return `${origin}/ws/chat?token=${encodeURIComponent(token || '')}`
}
