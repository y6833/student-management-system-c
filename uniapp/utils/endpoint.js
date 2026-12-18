const storageKey = 'xianxue.test.endpoint'
export const defaultBase = process.env.VUE_APP_BASE_URL || 'http://localhost:9001/sms'
export const configurable = typeof location !== 'undefined' && location.hostname === 'app.xianxue.invalid'

export function normalizeBase(input) {
  const value = input.trim()
  if (!/^(https?:\/\/)?[\w.-]+(:\d+)?(\/sms)?\/?$/i.test(value)) throw Error('请输入服务器地址，可包含端口和 /sms')
  const bare = !value.includes('://')
  const host = value.replace(/^https?:\/\//i, '').split(/[:/]/)[0]
  const numbers = host.split('.')
  const ipv4 = numbers.length === 4 && numbers.every(n => /^(0|[1-9]\d{0,2})$/.test(n) && +n <= 255)
  const [a,b] = numbers.map(Number)
  const lan = ipv4 && (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168))
  const url = new URL(bare ? (lan ? 'http://' : 'https://') + value : value)
  if (url.hostname !== host.toLowerCase() || url.port === '0' || url.hostname === 'app.xianxue.invalid')
    throw Error('请检查地址和端口')
  if (url.protocol === 'http:' && !lan) throw Error('仅局域网测试地址可使用 HTTP')
  if (bare && lan && !value.includes(':')) url.port = '9001'
  return url.origin + '/sms'
}

export function activeBase() {
  if (configurable) {
    try {
      const value = localStorage.getItem(storageKey)
      if (value) return normalizeBase(value)
    } catch { /* Ignore invalid stored addresses. */ }
  }
  return defaultBase
}

export function switchBase(base) {
  if (!configurable || normalizeBase(base) !== base) throw Error('地址无效')
  localStorage.removeItem('user')
  localStorage.setItem(storageKey, base)
  // Recreate the request client and close any sockets from the previous session.
  location.replace(location.origin + '/?switch=' + Date.now() + '#/pages/login/login')
}
