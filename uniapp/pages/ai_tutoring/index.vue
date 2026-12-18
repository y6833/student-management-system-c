<template>
  <view class="ai-page">
    <!-- 顶部栏 -->
    <view class="top-bar">
      <view v-if="activeSession" class="back-btn" @click="closeSession">‹ 会话列表</view>
      <text class="page-title">{{ activeSession ? activeSession.title : 'AI 伴学辅导' }}</text>
      <button v-if="!activeSession" class="new-btn" @click="showCreate = true">+ 新答疑</button>
      <text
        v-else-if="activeSession.status !== 'completed'"
        class="finish-btn"
        @click="markCompleted"
      >
        结束会话
      </text>
    </view>

    <!-- 视图1：会话列表 -->
    <view v-if="!activeSession" class="session-list-wrap">
      <view class="quick-prompts">
        <view class="quick-title">快捷提问模板</view>
        <view class="prompt-chips">
          <text
            v-for="p in quickTemplates"
            :key="p.title"
            class="prompt-chip"
            @click="quickStart(p)"
          >
            {{ p.title }}
          </text>
        </view>
      </view>

      <view v-if="loadingSessions" class="state">正在加载辅导记录…</view>
      <view v-else-if="!sessions.length" class="state">
        暂无 AI 辅导记录，点击右上角“+ 新答疑”开始提问
      </view>
      <view v-else>
        <view
          v-for="s in sessions"
          :key="s.id"
          class="session-card"
          @click="openSession(s)"
        >
          <view class="session-top">
            <text class="session-title">{{ s.title }}</text>
            <text class="status-pill" :class="s.status">
              {{ s.status === 'completed' ? '已完成' : '进行中' }}
            </text>
          </view>
          <view class="session-meta">
            <text>{{ s.subjectId || '通用学科' }} · {{ typeLabel(s.type) }}</text>
            <text>{{ s.messageCount || 0 }} 条消息</text>
          </view>
          <view v-if="s.summary" class="session-summary">{{ s.summary }}</view>
        </view>
      </view>
    </view>

    <!-- 视图2：对话流 -->
    <template v-else>
      <scroll-view class="msg-scroll" scroll-y :scroll-top="scrollTop">
        <view v-if="loadingMessages" class="state">正在加载对话…</view>
        <view v-for="m in messages" :key="m.id" class="bubble-row" :class="{ mine: m.role === 'user' }">
          <view class="avatar" :class="m.role === 'user' ? 'stu' : 'ai'">
            {{ m.role === 'user' ? '我' : 'AI' }}
          </view>
          <view class="bubble">{{ m.content }}</view>
        </view>
        <view v-if="sending" class="state">AI 正在思考解答…</view>
      </scroll-view>

      <view class="composer">
        <view v-if="activeSession.status === 'completed'" class="completed-tip">
          该会话已结束，可返回列表新建答疑
        </view>
        <view v-else class="input-row">
          <input
            v-model="draft"
            class="msg-input"
            placeholder="输入你的作业或知识点问题…"
            confirm-type="send"
            @confirm="handleSend"
          />
          <button class="send-btn" :disabled="sending || !draft.trim()" @click="handleSend">
            发送
          </button>
        </view>
      </view>
    </template>

    <!-- 新建辅导会话弹窗 -->
    <view v-if="showCreate" class="modal-mask" @click="showCreate = false">
      <view class="modal-sheet" @click.stop>
        <view class="modal-head">
          <text class="modal-title">新建 AI 辅导会话</text>
          <text class="modal-close" @click="showCreate = false">取消</text>
        </view>
        <view class="form-item">
          <text class="form-label">问题标题</text>
          <input v-model="createForm.title" class="form-input" placeholder="例如：二次函数最值问题" />
        </view>
        <view class="form-item">
          <text class="form-label">所属学科</text>
          <picker :range="subjects" :value="subjectIndex" @change="e => (subjectIndex = Number(e.detail.value))">
            <view class="picker-box">{{ subjects[subjectIndex] }} ▾</view>
          </picker>
        </view>
        <view class="form-item">
          <text class="form-label">辅导类型</text>
          <picker :range="typeNames" :value="typeIndex" @change="e => (typeIndex = Number(e.detail.value))">
            <view class="picker-box">{{ typeNames[typeIndex] }} ▾</view>
          </picker>
        </view>
        <button class="submit-btn" :disabled="creating" @click="submitCreate">
          {{ creating ? '创建中…' : '开始辅导' }}
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import {
  getMyTutorings,
  createTutoring,
  getTutoringMessages,
  sendTutoringMessage,
  updateTutoringStatus
} from '@/api/aiTutoring'

export default {
  data() {
    return {
      sessions: [],
      loadingSessions: true,
      activeSession: null,
      messages: [],
      loadingMessages: false,
      draft: '',
      sending: false,
      scrollTop: 0,
      showCreate: false,
      creating: false,
      createForm: { title: '' },
      subjects: ['数学', '语文', '英语', '物理', '化学', '生物', '历史', '地理', '通用'],
      subjectIndex: 0,
      typeCodes: ['homework_help', 'concept_explanation', 'problem_solving', 'exam_preparation', 'general'],
      typeNames: ['作业辅导', '概念讲解', '解题思路', '考前复习', '通用辅导'],
      typeIndex: 0,
      quickTemplates: [
        { title: '数学函数解题思路', subject: '数学', type: 'problem_solving' },
        { title: '英语作文结构润色', subject: '英语', type: 'homework_help' },
        { title: '物理力学概念梳理', subject: '物理', type: 'concept_explanation' },
        { title: '期中/期末考前复习计划', subject: '通用', type: 'exam_preparation' }
      ]
    }
  },
  onShow() {
    if (!this.activeSession) this.loadSessions()
  },
  methods: {
    async loadSessions() {
      this.loadingSessions = true
      try {
        const res = await getMyTutorings(20)
        if (Number(res.code) === 200) {
          this.sessions = Array.isArray(res.data) ? res.data : []
        }
      } catch (e) {
        uni.showToast({ title: '加载会话失败', icon: 'none' })
      } finally {
        this.loadingSessions = false
      }
    },
    async openSession(session) {
      this.activeSession = session
      this.messages = []
      this.loadingMessages = true
      try {
        const res = await getTutoringMessages(session.id)
        if (Number(res.code) === 200) {
          this.messages = Array.isArray(res.data) ? res.data : []
          this.scrollToEnd()
        }
      } finally {
        this.loadingMessages = false
      }
    },
    closeSession() {
      this.activeSession = null
      this.messages = []
      this.loadSessions()
    },
    async quickStart(tpl) {
      this.creating = true
      try {
        const res = await createTutoring({
          title: tpl.title,
          subjectId: tpl.subject,
          type: tpl.type
        })
        if (Number(res.code) === 200 && res.data) {
          await this.openSession(res.data)
        } else {
          uni.showToast({ title: res.message || '创建失败', icon: 'none' })
        }
      } finally {
        this.creating = false
      }
    },
    async submitCreate() {
      const title = this.createForm.title.trim()
      if (!title) {
        uni.showToast({ title: '请输入问题标题', icon: 'none' })
        return
      }
      this.creating = true
      try {
        const res = await createTutoring({
          title,
          subjectId: this.subjects[this.subjectIndex],
          type: this.typeCodes[this.typeIndex]
        })
        if (Number(res.code) === 200 && res.data) {
          this.showCreate = false
          this.createForm.title = ''
          await this.openSession(res.data)
        } else {
          uni.showToast({ title: res.message || '创建失败', icon: 'none' })
        }
      } finally {
        this.creating = false
      }
    },
    async handleSend() {
      const content = this.draft.trim()
      if (!content || this.sending || !this.activeSession) return
      this.sending = true
      const localUserMsg = { id: 'tmp_' + Date.now(), role: 'user', content }
      this.messages.push(localUserMsg)
      this.draft = ''
      this.scrollToEnd()
      try {
        const res = await sendTutoringMessage(this.activeSession.id, content)
        if (Number(res.code) === 200 && res.data) {
          this.messages.push(res.data)
          this.scrollToEnd()
        } else {
          uni.showToast({ title: res.message || 'AI 暂不可用，请稍后重试', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '发送失败，请检查网络或AI配置', icon: 'none' })
      } finally {
        this.sending = false
      }
    },
    async markCompleted() {
      if (!this.activeSession) return
      const res = await updateTutoringStatus(this.activeSession.id, 'completed')
      if (Number(res.code) === 200) {
        this.activeSession = {...this.activeSession,status:'completed'}
        uni.showToast({ title: '已结束本次辅导', icon: 'none' })
      }
    },
    scrollToEnd() {
      this.$nextTick(() => {
        this.scrollTop = this.messages.length * 1000 + Date.now() % 100
      })
    },
    typeLabel(type) {
      const idx = this.typeCodes.indexOf(type)
      return idx >= 0 ? this.typeNames[idx] : '通用辅导'
    }
  }
}
</script>

<style scoped>
.ai-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--window-top) - var(--window-bottom));
  background: #f5f7fe;
}
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  background: #fff;
  border-bottom: 1px solid #e8eefb;
}
.page-title {
  font-size: 16px;
  font-weight: 700;
  color: #1f2d4d;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.back-btn,
.finish-btn {
  font-size: 13px;
  color: #315bff;
  flex-shrink: 0;
}
.new-btn {
  margin: 0;
  font-size: 12px;
  padding: 4px 12px;
  line-height: 1.5;
  background: #315bff;
  color: #fff;
  border-radius: 14px;
  border: 0;
}
.session-list-wrap {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
}
.quick-prompts {
  background: #fff;
  border-radius: 16px;
  padding: 12px 14px;
  margin-bottom: 14px;
  box-shadow: 0 4px 14px rgba(34, 58, 122, 0.05);
}
.quick-title {
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  margin-bottom: 8px;
}
.prompt-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.prompt-chip {
  font-size: 12px;
  color: #315bff;
  background: #eef3ff;
  padding: 5px 10px;
  border-radius: 12px;
}
.session-card {
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 10px;
  box-shadow: 0 4px 14px rgba(34, 58, 122, 0.05);
}
.session-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.session-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2d4d;
}
.status-pill {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  background: #dbeafe;
  color: #1d4ed8;
}
.status-pill.completed {
  background: #e2e8f0;
  color: #64748b;
}
.session-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #7c8ba8;
  margin-top: 6px;
}
.session-summary {
  font-size: 12px;
  color: #64748b;
  margin-top: 6px;
}
.msg-scroll {
  flex: 1;
  padding: 14px;
  box-sizing: border-box;
  overflow: hidden;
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
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}
.avatar.ai {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}
.avatar.stu {
  background: #315bff;
}
.bubble {
  max-width: 78%;
  background: #fff;
  color: #1e293b;
  padding: 10px 12px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);
}
.bubble-row.mine .bubble {
  background: linear-gradient(135deg, #315bff, #4f79ff);
  color: #fff;
}
.composer {
  padding: 10px 12px;
  background: #fff;
  border-top: 1px solid #e8eefb;
}
.completed-tip {
  text-align: center;
  font-size: 13px;
  color: #64748b;
  padding: 8px;
}
.input-row {
  display: flex;
  gap: 8px;
  align-items: center;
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
.state {
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  padding: 36px 12px;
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
  background: #fff;
  border-radius: 18px 18px 0 0;
  padding: 16px;
  box-sizing: border-box;
}
.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.modal-title {
  font-size: 16px;
  font-weight: 700;
  color: #1f2d4d;
}
.modal-close {
  font-size: 13px;
  color: #64748b;
}
.form-item {
  margin-bottom: 12px;
}
.form-label {
  display: block;
  font-size: 13px;
  color: #475569;
  margin-bottom: 6px;
}
.form-input,
.picker-box {
  height: 40px;
  line-height: 40px;
  background: #f3f6fd;
  border-radius: 10px;
  padding: 0 12px;
  font-size: 14px;
  color: #1e293b;
}
.submit-btn {
  margin-top: 8px;
  background: #315bff;
  color: #fff;
  border-radius: 12px;
  font-size: 15px;
}
</style>
