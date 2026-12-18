<template>
  <view class="study login">
    <view class="row"
      ><view class="wordmark"><image src="/static/flight.svg" mode="aspectFit" />闲学</view
      ><text class="role">学生端</text></view
    >
    <view class="cover flight-sky"
      ><image class="mascot" src="/static/campus-flight.webp" mode="aspectFit" aria-hidden="true"
    /></view>
    <view class="title">欢迎回来</view>
    <view class="muted">登录后查看课表、成绩与教师评语</view>
    <form class="form" @submit="login">
      <label for="user">账号</label>
      <input
        id="user"
        v-model.trim="username"
        name="username"
        autocomplete="username"
        placeholder="请输入学生账号"
        confirm-type="next"
      />
      <label for="pass">密码</label>
      <input
        id="pass"
        v-model="password"
        name="password"
        autocomplete="current-password"
        password
        placeholder="请输入密码"
        confirm-type="done"
        @confirm="login"
      />
      <view class="error" role="alert">{{ error }}</view>
      <button class="primary" :disabled="busy" :loading="busy" form-type="submit">
        {{ busy ? '正在登录…' : retry ? '重新登录' : '登录' }}
      </button>
    </form>
    <ServerPicker :disabled="busy"/>
  </view>
</template>
<script>
import ServerPicker from '@/components/ServerPicker.vue'
import { loginInfo } from '@/api/login'
export default {
  components:{ServerPicker},
  data: () => ({ username: '', password: '', busy: false, retry:false, error: '' }),
  methods: {
    async login() {
      if (this.busy) return
      if (!this.username || !this.password) {
        this.error = '请填写账号和密码'
        return
      }
      this.retry = false
      this.busy = true
      this.error = ''
      try {
        const res = await loginInfo({ username: this.username, password: this.password })
        if (Number(res.code) !== 200 || !res.data.token) {
          this.error = res.msg || res.message || '请核对账号和密码'
          return
        }
        const user = { ...res.data }
        delete user.password
        localStorage.setItem('user', JSON.stringify(user))
        uni.reLaunch({ url: '/pages/index/index' })
      } catch {
        this.retry = true
        this.error = '连接失败，请检查网络和服务器地址后重试'
      } finally {
        this.busy = false
      }
    },
  },
}
</script>

<style scoped>
.login {
  max-width: 500px;
  padding: calc(21px + var(--status-bar-height, 0px) + env(safe-area-inset-top)) 24px
    calc(38px + env(safe-area-inset-bottom));
}
.role {
  color: var(--muted);
  font-size: 14px;
}
.cover {
  display: flex;
  align-items: center;
  justify-content: center;
  height: clamp(155px, 26vh, 264px);
  margin: 19px 0 28px;
  border-radius: 24px;
  box-shadow: 0 12px 26px #345df41a;
}
.mascot {
  width: 92%;
  height: 96%;
}
.title {
  font-size: 27px;
  font-weight: 700;
  margin-bottom: 8px;
}
.form {
  display: block;
  margin-top: 26px;
}
label {
  display: block;
  margin: 18px 0 9px;
  font-size: 14px;
  font-weight: 600;
}
input {
  border: 1px solid #dce3f5;
  background: white;
  border-radius: 14px;
  padding: 0 15px;
  height: 50px;
  font-size: 16px;
}
input:focus-within {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px #dce6ff;
}
.error {
  color: #bc371f;
  font-size: 14px;
  min-height: 24px;
  margin: 8px 0;
}
@media (max-height: 675px) {
  .cover {
    height: 138px;
    margin: 14px 0 18px;
  }
  .form {
    margin-top: 12px;
  }
  label {
    margin: 12px 0 6px;
  }
}
</style>
