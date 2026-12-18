import {defineConfig,loadEnv} from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VUE_APP_')
  return {plugins:[uni()],define:{'process.env.VUE_APP_BASE_URL':JSON.stringify(env.VUE_APP_BASE_URL || 'http://localhost:9001/sms')}}
})
