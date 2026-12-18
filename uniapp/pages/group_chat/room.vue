<template>
  <view class="room-page">
    <!-- 顶部栏 -->
    <view class="room-top">
      <view class="room-title-wrap">
        <text class="room-title">{{ groupName }}</text>
        <text class="ws-tag" :class="wsConnected ? 'online' : 'offline'">
          {{ wsConnected ? '实时' : '同步中' }}
        </text>
      </view>
      <button class="members-btn" @click="showMembers = true">
        成员({{ detail ? detail.memberCount : 0 }})
      </button>
    </view>

    <!-- 群公告 -->
    <view v-if="detail && detail.announcement" class="ann-bar" @click="annExpanded = !annExpanded">
      <text class="ann-badge">公告</text>
      <text class="ann-content" :class="{ expanded: annExpanded }">{{ detail.announcement }}</text>
    </view>

    <!-- 消息列表 -->
    <scroll-view
      class="msg-scroll"
      scroll-y
      :scroll-top="scrollTop"
      :scroll-with-animation="true"
    >
      <view v-if="hasMore" class="load-more" @click="loadMore">
        {{ loadingMore ? '正在加载…' : '查看更早的消息' }}
      </view>

      <view v-if="loading" class="state-tip">正在加载聊天记录…</view>
      <view v-else-if="!messages.length" class="state-tip">还没有消息，发一句问好吧</view>

      <view v-for="msg in messages" :key="msg.id" class="msg-item">
        <view v-if="msg.msgType === 'system' || msg.recalled" class="sys-pill">
          <text v-if="msg.recalled">{{ msg.senderName }} 撤回了一条消息</text>
          <text v-else>{{ msg.content }}</text>
        </view>

        <view v-else-if="msg.msgType === 'announcement'" class="ann-card">
          <view class="ann-card-head">群公告 · {{ msg.senderName }}</view>
          <view class="ann-card-text">{{ msg.content }}</view>
          <view class="ann-card-time">{{ shortTime(msg.createTime) }}</view>
        </view>

        <view v-else class="bubble-row" :class="{ mine: isMine(msg) }">
          <view class="avatar" :class="roleClass(msg.senderRole)">
            {{ (msg.senderName || '?').slice(-2) }}
          </view>
          <view class="bubble-col">
            <view class="meta-line">
              <text class="sender">{{ msg.senderName }}</text>
              <text class="role-tag" :class="roleClass(msg.senderRole)">{{ roleLabel(msg.senderRole) }}</text>
              <text class="time">{{ shortTime(msg.createTime) }}</text>
            </view>
            <view v-if="msg.msgType === 'image'" class="bubble-box media-box" @click="previewImg(msg.fileUrl)">
              <image :src="msg.fileUrl" mode="widthFix" class="chat-img" />
            </view>
            <view v-else-if="msg.msgType === 'file'" class="bubble-box file-box" @click="openFile(msg.fileUrl)">
              <text class="file-title">📄 {{ msg.fileName || msg.content }}</text>
              <text class="file-sub">点击查看/下载附件</text>
            </view>
            <view v-else-if="msg.msgType === 'exam_card'" class="exam-card" @click="openExamCard(msg)">
              <view class="exam-head">考试通知</view>
              <view class="exam-title">{{ parseExamCard(msg).examName || msg.content }}</view>
              <view class="exam-meta">
                {{ [parseExamCard(msg).examDate, parseExamCard(msg).examGrade, parseExamCard(msg).examMajor].filter(Boolean).join(' · ') }}
              </view>
              <view v-if="parseExamCard(msg).note" class="exam-note">{{ parseExamCard(msg).note }}</view>
              <view class="exam-link">查看我的成绩报告 ›</view>
            </view>
            <view v-else class="bubble-box">
              <text v-if="isMentioningMe(msg)" class="mention-tag">@提到了我</text>
              <text class="bubble-text">{{ msg.content }}</text>
            </view>
            <view v-if="canRecall(msg)" class="recall-link" @click="handleRecall(msg)">撤回</view>
          </view>
        </view>
      </view>
      <view class="bottom-spacer" />
    </scroll-view>

    <!-- 底部输入栏 -->
    <view class="composer">
      <view v-if="muteTip" class="mute-tip">{{ muteTip }}</view>
      <template v-else>
        <view v-if="selectedMentions.length" class="mention-bar">
          <text
            v-for="m in selectedMentions"
            :key="m.key"
            class="mention-chip"
            @click="removeMention(m.key)"
          >
            @{{ m.name }} ×
          </text>
        </view>
        <view class="input-row">
          <button class="tool-btn" @click="pickImage">图</button>
          <button class="tool-btn" @click="showMentionPicker = true">@</button>
          <input
            v-model="draft"
            class="msg-input"
            placeholder="输入消息…"
            confirm-type="send"
            :maxlength="1000"
            @confirm="handleSend"
          />
          <button class="send-btn" :disabled="sending || !draft.trim()" @click="handleSend">
            {{ sending ? '发送中' : '发送' }}
          </button>
        </view>
      </template>
    </view>

    <!-- @成员选择弹窗 -->
    <view v-if="showMentionPicker" class="modal-mask" @click="showMentionPicker = false">
      <view class="modal-sheet" @click.stop>
        <view class="modal-head">
          <text class="modal-title">选择要 @ 的群成员</text>
          <text class="modal-close" @click="showMentionPicker = false">关闭</text>
        </view>
        <scroll-view scroll-y class="member-scroll">
          <view
            v-for="m in mentionableMembers"
            :key="m.userRole + ':' + m.userId"
            class="member-row"
            @click="addMention(m)"
          >
            <view class="member-left">
              <text class="member-name">{{ m.userName }}</text>
              <text class="role-tag" :class="roleClass(m.userRole)">{{ roleLabel(m.userRole) }}</text>
            </view>
            <text class="modal-close">@TA</text>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 成员弹窗 -->
    <view v-if="showMembers" class="modal-mask" @click="showMembers = false">
      <view class="modal-sheet" @click.stop>
        <view class="modal-head">
          <text class="modal-title">群成员（{{ detail ? detail.memberCount : 0 }}）</text>
          <text class="modal-close" @click="showMembers = false">关闭</text>
        </view>
        <scroll-view scroll-y class="member-scroll">
          <view
            v-for="m in (detail ? detail.members : [])"
            :key="m.userRole + ':' + m.userId"
            class="member-row"
          >
            <view class="member-left">
              <text class="member-name">{{ m.userName }}</text>
              <text class="role-tag" :class="roleClass(m.userRole)">{{ roleLabel(m.userRole) }}</text>
            </view>
            <view class="member-right">
              <text v-if="m.memberRole === 'owner'" class="owner-tag">群主</text>
              <text v-else-if="m.memberRole === 'admin'" class="admin-tag">管理员</text>
              <text v-if="m.muted" class="muted-tag">已禁言</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { currentUser } from '@/utils/request'
import {
  getGroupDetail,
  getGroupMessages,
  sendGroupMessage,
  recallGroupMessage,
  markGroupRead,
  uploadChatFile,
  buildChatWsUrl
} from '@/api/groupChat'

export default {
  data() {
    return {
      groupId: '',
      groupName: '群聊',
      user: currentUser(),
      detail: null,
      messages: [],
      hasMore: false,
      loading: true,
      loadingMore: false,
      draft: '',
      sending: false,
      selectedMentions: [],
      showMentionPicker: false,
      scrollTop: 0,
      annExpanded: false,
      showMembers: false,
      ws: null,
      wsConnected: false,
      wsTimer: null,
      pollTimer: null
    }
  },
  computed: {
    myUserId() {
      return String(this.user.roleId || this.user.username || '')
    },
    myUserRole() {
      return Number(this.user.roleName || 4)
    },
    muteTip() {
      if (!this.detail || this.detail.canManage) return ''
      if (this.detail.mutedAll) return '当前群已开启全员禁言'
      if (this.detail.myMuted) return '您已被管理员禁言，暂时无法发言'
      return ''
    },
    mentionableMembers() {
      if (!this.detail || !Array.isArray(this.detail.members)) return []
      return this.detail.members.filter(
        m => !(String(m.userId) === this.myUserId && Number(m.userRole) === this.myUserRole)
      )
    }
  },
  onLoad(options) {
    this.groupId = options.id || ''
    if (options.name) {
      this.groupName = decodeURIComponent(options.name)
      uni.setNavigationBarTitle({ title: this.groupName })
    }
    this.initRoom()
    this.connectWs()
    this.startPolling()
  },
  onUnload() {
    this.cleanup()
  },
  methods: {
    async initRoom() {
      if (!this.groupId) return
      this.loading = true
      try {
        const [dRes, mRes] = await Promise.all([
          getGroupDetail(this.groupId),
          getGroupMessages(this.groupId, { limit: 30 })
        ])
        if (String(dRes.code) === '200' && dRes.data) {
          this.detail = dRes.data
          this.groupName = dRes.data.name || this.groupName
          uni.setNavigationBarTitle({ title: this.groupName })
        }
        if (String(mRes.code) === '200' && mRes.data) {
          this.messages = mRes.data.messages || []
          this.hasMore = Boolean(mRes.data.hasMore)
        }
        this.scrollToEnd()
        this.markRead()
      } catch (e) {
        uni.showToast({ title: '加载聊天记录失败', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    async loadMore() {
      if (this.loadingMore || !this.messages.length) return
      this.loadingMore = true
      try {
        const res = await getGroupMessages(this.groupId, {
          beforeId: this.messages[0].id,
          limit: 30
        })
        if (String(res.code) === '200' && res.data) {
          this.messages = [...(res.data.messages || []), ...this.messages]
          this.hasMore = Boolean(res.data.hasMore)
        }
      } finally {
        this.loadingMore = false
      }
    },
    async handleSend() {
      const content = this.draft.trim()
      if (!content || this.sending || this.muteTip) return
      this.sending = true
      try {
        const res = await sendGroupMessage(this.groupId, {
          msgType: 'text',
          content,
          mentions: this.selectedMentions.map(m => m.key)
        })
        if (String(res.code) === '200' && res.data) {
          this.draft = ''
          this.selectedMentions = []
          this.appendIfAbsent(res.data)
        } else {
          uni.showToast({ title: res.msg || '发送失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '发送失败', icon: 'none' })
      } finally {
        this.sending = false
      }
    },
    addMention(member) {
      const key = `${member.userRole}:${member.userId}`
      if (!this.selectedMentions.some(m => m.key === key)) {
        this.selectedMentions.push({ key, name: member.userName })
      }
      if (!this.draft.includes(`@${member.userName}`)) {
        this.draft = `${this.draft}@${member.userName} `
      }
      this.showMentionPicker = false
    },
    removeMention(key) {
      this.selectedMentions = this.selectedMentions.filter(m => m.key !== key)
    },
    pickImage() {
      uni.chooseImage({
        count: 1,
        success: async chooseRes => {
          const path = chooseRes.tempFilePaths && chooseRes.tempFilePaths[0]
          if (!path) return
          uni.showLoading({ title: '上传中…' })
          try {
            const up = await uploadChatFile(path)
            if (String(up.code) === '200' && up.data) {
              const res = await sendGroupMessage(this.groupId, {
                msgType: 'image',
                content: '[图片]',
                fileUrl: up.data,
                fileName: 'image.jpg'
              })
              if (String(res.code) === '200' && res.data) {
                this.appendIfAbsent(res.data)
              }
            } else {
              uni.showToast({ title: (up && up.msg) || '图片上传失败', icon: 'none' })
            }
          } catch (e) {
            uni.showToast({ title: '图片发送失败', icon: 'none' })
          } finally {
            uni.hideLoading()
          }
        }
      })
    },
    previewImg(url) {
      if (!url) return
      uni.previewImage({ urls: [url] })
    },
    openFile(url) {
      if (!url) return
      if (typeof window !== 'undefined') {
        window.open(url, '_blank')
      }
    },
    parseExamCard(msg) {
      try {
        return msg && msg.extraJson ? JSON.parse(msg.extraJson) : {}
      } catch (e) {
        return {}
      }
    },
    openExamCard(msg) {
      const card = this.parseExamCard(msg)
      if (!card.examId) return
      uni.navigateTo({
        url: `/pages/scores_student/scores_student?examId=${encodeURIComponent(card.examId)}`
      })
    },
    isMentioningMe(msg) {
      if (!msg || !Array.isArray(msg.mentions) || !msg.mentions.length) return false
      const myKey = `${this.myUserRole}:${this.myUserId}`
      return msg.mentions.includes('all') || msg.mentions.includes(myKey)
    },
    handleRecall(msg) {
      uni.showModal({
        title: '撤回消息',
        content: '确认撤回这条消息吗？',
        success: async modalRes => {
          if (!modalRes.confirm) return
          const res = await recallGroupMessage(this.groupId, msg.id)
          if (String(res.code) === '200') {
            Object.assign(msg,{recalled:true,content:''})
          } else {
            uni.showToast({ title: res.msg || '撤回失败', icon: 'none' })
          }
        }
      })
    },
    markRead() {
      const lastId = this.messages.length ? this.messages[this.messages.length - 1].id : 0
      markGroupRead(this.groupId, lastId).catch(() => {})
    },
    connectWs() {
      const token = this.user && this.user.token
      if (!token || typeof WebSocket === 'undefined') return
      try {
        const ws = new WebSocket(buildChatWsUrl(token))
        this.ws = ws
        ws.onopen = () => {
          this.wsConnected = true
          clearInterval(this.wsTimer)
          this.wsTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ping' }))
            }
          }, 25000)
        }
        ws.onmessage = ev => {
          try {
            const p = JSON.parse(ev.data)
            if (p.groupId !== this.groupId) return
            if (p.type === 'message' && p.data) {
              this.appendIfAbsent(p.data)
              this.markRead()
            } else if (p.type === 'recall' && p.data) {
              const target = this.messages.find(m => m.id === p.data.id)
              if (target) {
                Object.assign(target,{recalled:true,content:''})
              }
            } else if (p.type === 'announcement' || p.type === 'group_updated') {
              getGroupDetail(this.groupId).then(r => {
                if (String(r.code) === '200') this.detail = r.data
              }).catch(() => {})
            }
          } catch (e) {
            // ignore
          }
        }
        ws.onclose = () => {
          this.wsConnected = false
          clearInterval(this.wsTimer)
        }
      } catch (e) {
        this.wsConnected = false
      }
    },
    startPolling() {
      this.pollTimer = setInterval(() => {
        if (this.wsConnected || !this.groupId) return
        getGroupMessages(this.groupId, { limit: 30 }).then(res => {
          if (String(res.code) === '200' && res.data && Array.isArray(res.data.messages)) {
            res.data.messages.forEach(m => this.appendIfAbsent(m))
          }
        }).catch(() => {})
      }, 8000)
    },
    cleanup() {
      clearInterval(this.wsTimer)
      clearInterval(this.pollTimer)
      if (this.ws) {
        this.ws.onclose = null
        this.ws.close()
        this.ws = null
      }
    },
    appendIfAbsent(msg) {
      if (!msg || !msg.id) return
      if (this.messages.some(m => m.id === msg.id)) return
      this.messages.push(msg)
      this.scrollToEnd()
    },
    scrollToEnd() {
      this.$nextTick(() => {
        this.scrollTop = this.messages.length * 1000 + Date.now() % 100
      })
    },
    isMine(msg) {
      return String(msg.senderId) === this.myUserId && Number(msg.senderRole) === this.myUserRole
    },
    canRecall(msg) {
      if (!msg || msg.recalled || msg.msgType === 'system' || msg.msgType === 'announcement' || !this.isMine(msg)) return false
      const ts = msg.createTime ? new Date(String(msg.createTime).replace(/-/g, '/')).getTime() : 0
      return Date.now() - ts <= 2 * 60 * 1000
    },
    roleLabel(role) {
      const map = { 1: '超管', 2: '管理', 3: '教师', 4: '学生' }
      return map[Number(role)] || '成员'
    },
    roleClass(role) {
      if (Number(role) <= 2) return 'role-admin'
      if (Number(role) === 3) return 'role-teacher'
      return 'role-student'
    },
    shortTime(t) {
      return t ? String(t).slice(5, 16) : ''
    }
  }
}
</script>

<style scoped>
.room-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fe;
}
.room-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  background: #fff;
  border-bottom: 1px solid #e8eefb;
}
.room-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}
.room-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d4d;
}
.ws-tag {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 8px;
}
.ws-tag.online {
  background: #dcfce7;
  color: #15803d;
}
.ws-tag.offline {
  background: #fef3c7;
  color: #b45309;
}
.members-btn {
  margin: 0;
  font-size: 12px;
  padding: 4px 10px;
  line-height: 1.5;
  background: #eef3ff;
  color: #315bff;
  border: 0;
  border-radius: 12px;
}
.ann-bar {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 14px;
  background: #fffbeb;
  border-bottom: 1px solid #fde68a;
}
.ann-badge {
  background: #f59e0b;
  color: #fff;
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 6px;
  flex-shrink: 0;
}
.ann-content {
  font-size: 12px;
  color: #92400e;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ann-content.expanded {
  white-space: normal;
}
.msg-scroll {
  flex: 1;
  padding: 12px 14px;
  box-sizing: border-box;
  overflow: hidden;
}
.load-more {
  text-align: center;
  font-size: 12px;
  color: #315bff;
  padding: 6px 0 12px;
}
.state-tip {
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  padding: 40px 0;
}
.sys-pill {
  text-align: center;
  margin: 10px 0;
}
.sys-pill text {
  display: inline-block;
  font-size: 12px;
  color: #7c8ba8;
  background: rgba(148, 163, 184, 0.18);
  padding: 3px 10px;
  border-radius: 10px;
}
.ann-card {
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 12px;
  padding: 10px 12px;
  margin: 10px 0;
}
.ann-card-head {
  font-size: 12px;
  font-weight: 600;
  color: #b45309;
  margin-bottom: 4px;
}
.ann-card-text {
  font-size: 13px;
  color: #451a03;
}
.ann-card-time {
  font-size: 11px;
  color: #a16207;
  text-align: right;
  margin-top: 4px;
}
.bubble-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
}
.bubble-row.mine {
  flex-direction: row-reverse;
}
.avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}
.avatar.role-admin {
  background: #7c3aed;
}
.avatar.role-teacher {
  background: #315bff;
}
.avatar.role-student {
  background: #0ea5e9;
}
.bubble-col {
  max-width: 74%;
  display: flex;
  flex-direction: column;
}
.bubble-row.mine .bubble-col {
  align-items: flex-end;
}
.meta-line {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 4px;
  font-size: 11px;
  color: #6b7b99;
}
.role-tag {
  padding: 1px 5px;
  border-radius: 5px;
  font-size: 10px;
  background: #e2e8f0;
  color: #475569;
}
.role-tag.role-teacher {
  background: #dbeafe;
  color: #1d4ed8;
}
.role-tag.role-admin {
  background: #ede9fe;
  color: #6d28d9;
}
.bubble-box {
  background: #fff;
  color: #1e293b;
  padding: 9px 12px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
}
.bubble-row.mine .bubble-box {
  background: linear-gradient(135deg, #315bff, #4d78ff);
  color: #fff;
}
.recall-link {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 4px;
}
.bottom-spacer {
  height: 16px;
}
.composer {
  padding: 10px 12px;
  background: #fff;
  border-top: 1px solid #e8eefb;
}
.mute-tip {
  text-align: center;
  padding: 8px;
  font-size: 13px;
  color: #92400e;
  background: #fef3c7;
  border-radius: 10px;
}
.input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.msg-input {
  flex: 1;
  height: 38px;
  background: #f3f6fd;
  border-radius: 19px;
  padding: 0 14px;
  font-size: 14px;
}
.send-btn {
  margin: 0;
  height: 38px;
  line-height: 38px;
  padding: 0 16px;
  border-radius: 19px;
  background: #315bff;
  color: #fff;
  font-size: 14px;
  border: 0;
}
.send-btn[disabled] {
  opacity: 0.5;
}
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: flex-end;
  z-index: 99;
}
.modal-sheet {
  width: 100%;
  max-height: 65vh;
  background: #fff;
  border-radius: 18px 18px 0 0;
  padding: 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}
.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d4d;
}
.modal-close {
  font-size: 13px;
  color: #315bff;
}
.member-scroll {
  max-height: 50vh;
}
.member-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #f1f5f9;
}
.member-left,
.member-right {
  display: flex;
  align-items: center;
  gap: 6px;
}
.member-name {
  font-size: 14px;
  color: #1e293b;
}
.owner-tag {
  font-size: 11px;
  color: #d97706;
  background: #fef3c7;
  padding: 1px 6px;
  border-radius: 6px;
}
.admin-tag {
  font-size: 11px;
  color: #059669;
  background: #d1fae5;
  padding: 1px 6px;
  border-radius: 6px;
}
.muted-tag {
  font-size: 11px;
  color: #dc2626;
  background: #fee2e2;
  padding: 1px 6px;
  border-radius: 6px;
}
.tool-btn {
  margin: 0;
  width: 34px;
  height: 34px;
  line-height: 34px;
  padding: 0;
  border-radius: 50%;
  background: #eef3ff;
  color: #315bff;
  font-size: 13px;
  font-weight: 600;
  border: 0;
  flex-shrink: 0;
}
.mention-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}
.mention-chip {
  font-size: 11px;
  background: #dbeafe;
  color: #1d4ed8;
  padding: 2px 8px;
  border-radius: 10px;
}
.mention-tag {
  display: block;
  font-size: 10px;
  color: #dc2626;
  background: #fee2e2;
  padding: 1px 6px;
  border-radius: 6px;
  margin-bottom: 4px;
  width: fit-content;
}
.media-box {
  padding: 4px;
  background: #fff !important;
}
.chat-img {
  width: 180px;
  border-radius: 10px;
  display: block;
}
.file-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: #fff !important;
  color: #1e293b !important;
}
.file-title {
  font-size: 13px;
  font-weight: 600;
}
.file-sub {
  font-size: 11px;
  color: #315bff;
}
.exam-card {
  background: #fff;
  border: 1px solid #bfdbfe;
  border-radius: 14px;
  padding: 10px 12px;
  width: 220px;
  box-shadow: 0 3px 10px rgba(49, 91, 255, 0.08);
}
.exam-head {
  font-size: 11px;
  font-weight: 600;
  color: #2563eb;
}
.exam-title {
  font-size: 14px;
  font-weight: 700;
  color: #1f2d4d;
  margin-top: 3px;
}
.exam-meta {
  font-size: 11px;
  color: #64748b;
  margin-top: 3px;
}
.exam-note {
  font-size: 12px;
  color: #334155;
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px dashed #e2e8f0;
}
.exam-link {
  font-size: 12px;
  font-weight: 600;
  color: #315bff;
  margin-top: 6px;
}
</style>
