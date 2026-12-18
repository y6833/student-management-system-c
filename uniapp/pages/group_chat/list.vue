<template>
  <view class="chat-list-page">
    <view class="header-bar">
      <text class="page-title">我的群聊</text>
      <text class="refresh-btn" @click="loadGroups">刷新</text>
    </view>

    <view v-if="loading" class="state">正在加载群聊…</view>
    <view v-else-if="error" class="state">
      {{ error }}
      <button class="retry-btn" @click="loadGroups">重新加载</button>
    </view>
    <view v-else-if="!groups.length" class="state">
      暂无所属班级群或讨论群
    </view>

    <view v-else class="list-wrap">
      <navigator
        v-for="g in groups"
        :key="g.id"
        class="group-card"
        :url="roomUrl(g)"
      >
        <view class="badge-avatar" :class="g.groupType">
          {{ g.groupType === 'class' ? '班' : '群' }}
        </view>
        <view class="card-body">
          <view class="top-row">
            <view class="name-wrap">
              <text class="group-name">{{ g.name }}</text>
              <text class="type-pill" :class="g.groupType">
                {{ g.groupType === 'class' ? '班级群' : '讨论群' }}
              </text>
            </view>
            <text class="time-text">{{ shortTime(g.lastMessage ? g.lastMessage.createTime : g.updateTime) }}</text>
          </view>
          <view class="bottom-row">
            <text class="preview-text">
              <text v-if="g.hasMentionMe" class="mention-flag">[有人@我] </text>
              <template v-if="g.lastMessage">
                {{ g.lastMessage.senderName }}: {{ g.lastMessage.content }}
              </template>
              <template v-else>{{ g.announcement || '点击进入群聊' }}</template>
            </text>
            <text v-if="g.unreadCount > 0" class="unread-dot">
              {{ g.unreadCount > 99 ? '99+' : g.unreadCount }}
            </text>
          </view>
        </view>
      </navigator>
    </view>
  </view>
</template>

<script>
import { getMyGroups } from '@/api/groupChat'

export default {
  data() {
    return {
      groups: [],
      loading: true,
      error: ''
    }
  },
  onShow() {
    this.loadGroups()
  },
  onPullDownRefresh() {
    this.loadGroups().finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    async loadGroups() {
      this.loading = !this.groups.length
      this.error = ''
      try {
        const res = await getMyGroups()
        if (String(res.code) === '200') {
          this.groups = Array.isArray(res.data) ? res.data : []
        } else {
          this.error = res.msg || '获取群聊列表失败'
        }
      } catch (e) {
        this.error = '网络异常，请稍后重试'
      } finally {
        this.loading = false
      }
    },
    roomUrl(g) {
      return `/pages/group_chat/room?id=${encodeURIComponent(g.id)}&name=${encodeURIComponent(g.name || '群聊')}`
    },
    shortTime(t) {
      return t ? String(t).slice(5, 16) : ''
    }
  }
}
</script>

<style scoped>
.chat-list-page {
  min-height: 100vh;
  background: #f5f7fe;
  padding: 14px;
  box-sizing: border-box;
}
.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.page-title {
  font-size: 18px;
  font-weight: 700;
  color: #1f2d4d;
}
.refresh-btn {
  font-size: 13px;
  color: #315bff;
}
.state {
  text-align: center;
  color: #7c8ba8;
  font-size: 14px;
  padding: 48px 12px;
}
.retry-btn {
  margin-top: 12px;
  font-size: 13px;
  background: #315bff;
  color: #fff;
  border-radius: 16px;
}
.group-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #fff;
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 10px;
  box-shadow: 0 4px 14px rgba(34, 58, 122, 0.06);
}
.badge-avatar {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  flex-shrink: 0;
}
.badge-avatar.class {
  background: linear-gradient(135deg, #315bff, #5b86ff);
}
.badge-avatar.custom {
  background: linear-gradient(135deg, #10b981, #34d399);
}
.card-body {
  flex: 1;
  min-width: 0;
}
.top-row,
.bottom-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.name-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.group-name {
  font-size: 15px;
  font-weight: 600;
  color: #1f2d4d;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.type-pill {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 6px;
  flex-shrink: 0;
}
.type-pill.class {
  background: #dbeafe;
  color: #1d4ed8;
}
.type-pill.custom {
  background: #d1fae5;
  color: #047857;
}
.time-text {
  font-size: 11px;
  color: #8c9ab5;
  flex-shrink: 0;
}
.bottom-row {
  margin-top: 6px;
}
.preview-text {
  font-size: 13px;
  color: #6b7b99;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.unread-dot {
  background: #ef4444;
  color: #fff;
  font-size: 11px;
  padding: 1px 7px;
  border-radius: 10px;
  flex-shrink: 0;
}
.mention-flag {
  color: #ef4444;
  font-weight: 600;
}
</style>
