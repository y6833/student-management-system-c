import request from '@/utils/request'

export function getMyTutorings(limit = 20) {
  return request.get('/student/ai/tutoring/my', { params: { limit } })
}

export function createTutoring(data) {
  return request.post('/student/ai/tutoring/create', data)
}

export function getTutoringMessages(tutoringId) {
  return request.get(`/student/ai/tutoring/${tutoringId}/messages`)
}

export function sendTutoringMessage(tutoringId, content) {
  return request.post(`/student/ai/tutoring/${tutoringId}/send`, { content })
}

export function updateTutoringStatus(tutoringId, status) {
  return request.put(`/student/ai/tutoring/${tutoringId}/status`, null, { params: { status } })
}
