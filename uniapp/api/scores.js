import request from '@/utils/request'

export async function getReport(examId) {
  if (!examId) throw new Error('请返回考试列表重新选择考试')
  const res = await request({ url: '/user/score/report', params: { examId } })
  if (Number(res.code) !== 200 || !res.data || !Array.isArray(res.data.scores)) {
    throw new Error(res.msg || res.message || '未能读取成绩')
  }
  return res.data
}

export const showValue = value => (value == null ? '—' : value)

export function scoreRate(value, max) {
  return value == null || !(max > 0) ? 0 : Math.min(100, Math.max(0, (value * 100) / max))
}
