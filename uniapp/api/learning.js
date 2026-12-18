import request from '@/utils/request'

export function getLearningResources(params = {}) {
  return request.get('/student/learning/resource/list', { params })
}

export function favoriteResource(data) {
  return request.post('/student/learning/resource/favorite', data)
}

export function unfavoriteResource(studentId, resourceId) {
  return request.delete('/student/learning/resource/unfavorite', {
    params: { studentId, resourceId }
  })
}

export function getEfficiencyByDateRange(params = {}) {
  return request.get('/student/learning/efficiency/getByDateRange', { params })
}

export function recordLearningEfficiency(data) {
  return request.post('/student/learning/efficiency/record', data)
}
export const getPlans = () => request.get('/student/learning/plans')
export const updateProgress = (id,progress,previous) =>
  request.put('/student/learning/plans/'+id+'/progress',{progress,previous})
