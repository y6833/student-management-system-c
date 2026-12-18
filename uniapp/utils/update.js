import {configurable} from './endpoint'
import {apiBase} from './request'

export function checkUpdate(manual=false) {
  if(!configurable) return
  location.href='xianxue-update://'+(manual?'manual':'auto')+'?api='+encodeURIComponent(apiBase)
}
