import axios from 'axios'

import { activeBase } from './endpoint'
export const apiBase = activeBase()
const request = axios.create({ baseURL: apiBase, timeout: 10000 })
let redirecting = false

export function currentUser() {
  try {
    return JSON.parse(localStorage.getItem('user')) || {}
  } catch {
    return {}
  }
}

request.interceptors.request.use(config => {
  const user = currentUser()
  if (user.token && config.url !== '/user/user/login') config.headers.token = user.token
  return config
})

function expired(config) {
  if (!config?.headers?.token || config.headers.token !== currentUser().token) {
    return Promise.reject(new Error('登录状态已变更'))
  }
  localStorage.removeItem('user')
  if (!redirecting) {
    redirecting = true
    uni.reLaunch({
      url: '/pages/login/login',
      complete: () => {
        redirecting = false
      },
    })
  }
  return Promise.reject(new Error('登录已过期，请重新登录'))
}

request.interceptors.response.use(
  response => {
    if (response.config.url === '/user/user/login') return response.data
    return Number(response.data.code) === 401 ? expired(response.config) : response.data
  },
  error => {
    if (error.response?.status === 401) {
      if (error.config?.url === '/user/user/login') return { code: 401, msg: '账号或密码错误' }
      return expired(error.config)
    }
    return Promise.reject(Object.assign(new Error('连接失败，请检查网络后重试'),{offline:!error.response}))
  }
)

export default request
