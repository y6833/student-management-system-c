<template>
  <view class="study profile">
    <view class="avatar">
      <image
        :src="user.avatar || '/static/profile-icon.svg'"
        mode="aspectFill"
        aria-label="更换头像"
        @tap="chooseImage"
      ></image>
    </view>
    <button class="nickname" @click="edit({ key: 'name', title: '姓名' })">
      {{ student.name || user.name || '填写姓名'
      }}<text aria-hidden="true"> ✎</text>
    </button>
    <view class="info">
      <view v-for="field in fields" :key="field.key">
        <button v-if="field.editable" class="item editable" @click="edit(field)">
          <text class="item-title">{{ field.title }}</text>
          <text v-if="field.key === 'password'" class="item-value change">{{
            student.password ? '已修改，待保存' : '修改密码'
          }}</text>
          <text v-else class="item-value" :class="{ empty: !student[field.key] }">{{
            student[field.key] || '点击填写'
          }}</text>
          <text aria-hidden="true">›</text>
        </button>
        <view v-else class="item">
          <text class="item-title">{{ field.title }}</text>
          <text class="item-value">{{
            student[field.key] || (field.key === 'id' ? user.roleId : '—')
          }}</text>
        </view>
      </view>
    </view>
    <view v-if="editing" class="veil" @click.self="editing=false">
      <view class="editor">
        <view class="heading">{{ field.title }}</view>
        <picker v-if="field.key==='gender'" :range="['男','女']" :value="draft==='女'?1:0" @change="draft=Number($event.detail.value)===1?'女':'男'">
          <view>{{ draft || '请选择性别' }} ▾</view>
        </picker>
        <picker v-else-if="field.key==='birthday'" mode="date" :value="draft" @change="draft=$event.detail.value">
          <view>{{ draft || '请选择生日' }} ▾</view>
        </picker>
        <input v-else v-model="draft" :password="field.key==='password'" :placeholder="'请输入'+field.title" @confirm="confirmEdit"/>
        <view class="actions"><button @click="editing=false;draft=''">取消</button><button class="save" @click="confirmEdit">确定</button></view>
      </view>
    </view>
    <button v-if="androidApp" class="update-btn" @click="checkUpdate(true)">检查版本更新　›</button>
    <ServerPicker :disabled="saving"/>
    <view class="modify">
      <button plain class="modify-btn" @click="logOut">退出登录</button>
      <button type="primary" class="modify-btn save" :loading="saving" @click="save"
        >保存修改</button
      >
    </view>
  </view>
</template>

<script>
import { checkUpdate } from '@/utils/update'
import { configurable } from '@/utils/endpoint'
import ServerPicker from '@/components/ServerPicker.vue'
import { apiBase, currentUser } from '@/utils/request'
import { updataUser } from '@/api/user'
import { getStuByRoleId, updatastudent } from '@/api/student'
export default {
  components:{ServerPicker},
  data() {
    return {
      androidApp: configurable,
      saving: false,
      imageUrl: '',
      user: {},
      student: {},
      editing: false,
      field: {},
      draft: '',
      fields: [
        { key: 'id', title: '学号' },
        { key: 'gender', title: '性别', editable: true },
        { key: 'grade', title: '年级' },
        { key: 'classId', title: '班级' },
        { key: 'major', title: '专业' },
        { key: 'password', title: '密码', editable: true },
        { key: 'birthday', title: '生日', editable: true },
        { key: 'email', title: '邮箱', editable: true },
        { key: 'phone', title: '电话', editable: true },
        { key: 'address', title: '地址', editable: true },
      ],
    }
  },
  mounted() {
    this.user = currentUser()
    this.getStudentInfo()
  },
  methods: {
    checkUpdate,
    chooseImage() {
      // 调用uni.chooseImage API选择图片
      uni.chooseImage({
        count: 1, // 默认9，设置图片的数量
        sizeType: ['original', 'compressed'], // 可以指定是原图还是压缩图，默认二者都有
        sourceType: ['album', 'camera'], // 可以指定来源是相册还是相机，默认二者都有
        success: res => {
          // 返回选定图片的临时文件路径列表
          this.imageUrl = res.tempFilePaths[0]
          this.uploadImage() // 上传图片
        },
      })
    },
    uploadImage() {
      // 调用uni.uploadFile API上传图片
      uni.uploadFile({
        url: apiBase + '/file/upload', // 服务器URL地址
        filePath: this.imageUrl, // 需要上传的文件路径
        name: 'file', // 文件对应的 key，开发者在服务器端通过这个 key 可以获取到文件二进制内容
        header: {token:this.user.token},
        fail: () => uni.showToast({title:'头像上传失败',icon:'none'}),
        success: res => {
          let obj
          try { obj=JSON.parse(res.data) } catch { obj=null }
          if(Number(obj?.code)!==200 || !obj.data) return uni.showToast({title:'头像上传失败',icon:'none'})
          this.user={...this.user, avatar:obj.data}
          localStorage.setItem('user', JSON.stringify(this.user))
        },
      })
    },

    edit(field) {
      this.field = field
      this.draft = this.student[field.key] || ''
      this.editing = true
    },
    confirmEdit() {
      this.student = { ...this.student, [this.field.key]: this.draft }
      this.draft = ''
      this.editing = false
    },
    async getStudentInfo() {
      try {
        const res = await getStuByRoleId(this.user.roleId)
        if (Number(res.code) !== 200 || !res.data) throw new Error('资料加载失败')
        this.student = { ...res.data }
        delete this.student.password
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' })
      }
    },
    async save() {
      if (!this.student.id || this.saving) return
      this.saving = true
      try {
        const avatar = await updataUser({ avatar: this.user.avatar })
        if (Number(avatar.code) !== 200) throw new Error('头像保存失败')
        const res = await updatastudent(this.student)
        if (Number(res.code) !== 200) throw new Error(res.msg || '资料保存失败')
        if (this.student.password) {
          this.logOut()
          return
        }
        uni.showToast({ title: '修改成功', icon: 'success' })
      } catch (e) {
        uni.showToast({ title: e.message, icon: 'none' })
      } finally {
        this.saving = false
      }
    },
    logOut() {
      localStorage.removeItem('user')
      uni.reLaunch({ url: '/pages/login/login' })
    },
  },
}
</script>

<style scoped>
.avatar {
  text-align: center;
}
.avatar image {
  border: 5px solid white;
  border-radius: 50%;
  background: var(--soft);
  width: 80px;
  height: 80px;
  box-shadow: 0 5px 20px #2348c51c;
}
.study .nickname {
  width: 100%;
  gap: 9px;
  font-size: 22px;
  font-weight: bold;
  margin: 4px 0 12px;
}
.info {
  background: white;
  padding: 0 16px;
  border-radius: 18px;
}
.study .item {
  border-radius: 0;
  width: 100%;
  font-size: 15px;
  line-height: 1.45;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.study .item:last-child {
  border: 0;
}
.item-title {
  color: var(--muted);
  flex-shrink: 0;
}
.item-value {
  flex: 1;
  text-align: right;
  overflow-wrap: anywhere;
}
.editable i,
.empty {
  color: var(--muted);
  font-size: 14px;
}
.nickname i {
  font-size: 16px;
  color: var(--blue);
}
.profile .actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
.profile .actions .save {
  background: var(--blue);
  color: white;
}
.change {
  color: var(--blue);
}
.update-btn{margin-top:15px;background:#fff;color:#3158eb;font-size:14px;border-radius:14px;line-height:44px}.update-btn::after{border:0}
.modify {
  margin: 22px 0;
  display: flex;
  gap: 14px;
}
.modify .modify-btn {
  flex: 1;
  min-height: 46px;
  border-radius: 13px;
  background: white;
  color: var(--ink);
}
.modify .save {
  background: var(--blue);
  border-color: var(--blue);
  color: white;
}
.veil{position:fixed;inset:0;background:#0d1f4966;display:grid;place-items:center;z-index:10}
.editor{width:min(360px,88vw);padding:20px;background:white;border-radius:20px;box-sizing:border-box}
.editor input,.editor picker{margin:18px 0;background:#eff3ff;padding:12px;border-radius:12px}
.actions button{margin:0;padding:0 22px;font-size:15px}
</style>
