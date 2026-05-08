import { defineStore } from 'pinia'
import { getConversations, markConversationAsRead } from '@/api/conversation'
import { getTotalUnreadMessageCount } from '@/api/message'
import { getFullImageUrl } from '@/config/file-config'
import { baseUrl } from '@/utils/request'

export const useMessageStore = defineStore('message', {
  state: () => ({
    totalUnreadCount: 0,
    unreadMessagesByConversation: {},
    conversations: [],
    isRefreshingUnread: false,
    refreshDebounceTimer: null,
    lastRefreshTime: 0,
    messageCache: {}, // 存储每个会话的消息
    syncStatus: {}, // 同步状态
    pendingMessages: [], // 待发送消息队列
    notificationEnabled: true, // 是否启用新消息通知
    lastReadTimes: {} // 记录每个会话的最后已读时间
  }),
  
  getters: {
    // 获取指定会话的未读消息数
    getUnreadCountByConversation: (state) => (type, targetId) => {
      const key = `${type}_${targetId}`
      return state.unreadMessagesByConversation[key] || 0
    },
    
    // 获取格式化后的会话列表（包含最后消息摘要和时间格式化）
    formattedConversations: (state) => {
      return state.conversations.map(conversation => {
        // 格式化最后消息
        const lastMessageText = formatLastMessage(conversation.lastMessage)
        
        // 格式化时间
        const lastMessageTime = formatTime(conversation?.lastMessage?.sentAt)
        
        // 处理头像URL
        const avatarUrl = conversation.avatar ? getFullImageUrl(conversation.avatar, baseUrl) : '/static/default-avatar.png'
        
        return {
          ...conversation,
          lastMessageText,
          lastMessageTime,
          avatarUrl,
          // 消息预览 - 限制长度
          preview: lastMessageText && lastMessageText.length > 20 
                  ? lastMessageText.substring(0, 20) + '...' 
                  : lastMessageText
        }
      })
    },
    
    // 获取收到新消息的会话列表
    activeConversations: (state) => {
      return state.conversations.filter(conv => conv.unreadCount > 0)
    }
  },
  
  actions: {
    // 防抖更新未读消息总数
    updateTotalUnreadCount(count) {
      if (this.isRefreshingUnread || this.totalUnreadCount === count) {
        return;
      }
      
      this.totalUnreadCount = count;
      
      this.isRefreshingUnread = true;
      
      if (this.refreshDebounceTimer) {
        clearTimeout(this.refreshDebounceTimer);
      }
      
      this.refreshDebounceTimer = setTimeout(() => {
        try {
          // 更新TabBar角标
          if (this.totalUnreadCount > 0) {
            uni.setTabBarBadge({
              index: 0,
              text: this.totalUnreadCount.toString()
            })
          } else {
            uni.removeTabBarBadge({
              index: 0
            })
          }
        } catch (error) {
          console.log('设置标签栏角标失败，可能是自定义标签栏', error)
        }
        
        // 发送事件通知
        uni.$emit('refreshUnread', this.totalUnreadCount)
        uni.$emit('unreadMessageCountChanged', this.totalUnreadCount)
        
        this.isRefreshingUnread = false;
        this.refreshDebounceTimer = null;
      }, 300);
    },
    
    // 更新指定会话的未读消息数
    updateUnreadCountByConversation(type, targetId, count) {
      const key = `${type}_${targetId}`
      
      // 只有当数量变化时才更新
      if (this.unreadMessagesByConversation[key] !== count) {
        console.log(`更新会话 ${type}:${targetId} 的未读消息数: ${count}`)
        this.unreadMessagesByConversation[key] = count
        
        // 找到对应的会话并更新
        const conversation = this.conversations.find(
          item => item.type === type && item.targetId === targetId
        )
        
        if (conversation) {
          conversation.unreadCount = count
        }
        
        // 重新计算总未读消息数
        this.recalculateTotalUnreadCount()
      }
    },
    
    // 更新未读消息总数（从服务器获取）
    async refreshTotalUnreadCount() {
      try {
        const count = await getTotalUnreadMessageCount()
        this.updateTotalUnreadCount(count)
        return count
      } catch (error) {
        console.error('获取未读消息总数失败:', error)
        return this.totalUnreadCount
      }
    },
    
    // 重新计算未读消息总数
    recalculateTotalUnreadCount() {
      let total = 0
      for (const key in this.unreadMessagesByConversation) {
        total += this.unreadMessagesByConversation[key]
      }
      
      // 只在总数变化时更新
      if (this.totalUnreadCount !== total) {
        this.updateTotalUnreadCount(total)
      }
    },
    
    // 从会话列表更新所有未读消息计数
    updateFromConversations(conversations) {
      if (!Array.isArray(conversations)) {
        console.warn('会话列表不是数组:', conversations)
        return
      }
      
      // 判断是否与当前列表相同（避免不必要的更新）
      const currentIds = this.conversations.map(c => `${c.type}_${c.targetId}`).sort().join(',')
      const newIds = conversations.map(c => `${c.type}_${c.targetId}`).sort().join(',')
      
      const hasContentChanged = conversations.some((conv, index) => {
        const oldConv = this.conversations[index]
        return !oldConv || 
               oldConv.unreadCount !== conv.unreadCount || 
               (oldConv.lastMessage && conv.lastMessage && 
                oldConv.lastMessage.id !== conv.lastMessage.id)
      })
      
      // 如果会话列表相同且内容未变，则跳过更新
      if (currentIds === newIds && !hasContentChanged) {
        console.log('会话列表未变化，跳过更新')
        return
      }
      
      console.log('更新会话列表', conversations.length)
      this.conversations = conversations
      
      // 清空当前未读消息计数
      this.unreadMessagesByConversation = {}
      
      // 遍历会话列表，更新每个会话的未读消息数
      let total = 0
      if (Array.isArray(conversations)) {
        conversations.forEach(conversation => {
          if (conversation && conversation.targetId) {
            const key = `${conversation.type}_${conversation.targetId}`
            const unreadCount = conversation.unreadCount || 0
            this.unreadMessagesByConversation[key] = unreadCount
            total += unreadCount
          }
        })
      }
      
      // 更新总未读消息数
      this.updateTotalUnreadCount(total)
    },
    
    // 获取会话列表并更新未读消息计数
    async fetchConversationsAndUpdateUnread(forceRefresh = false) {
      // 防止频繁请求，添加节流控制
      const now = Date.now()
      if (!forceRefresh && this.isRefreshingUnread && now - this.lastRefreshTime < 5000) {
        console.log('获取会话请求过于频繁，跳过')
        return this.conversations
      }
      
      try {
        this.isRefreshingUnread = true
        this.lastRefreshTime = now
        
        // 如果没有强制刷新且有缓存，先使用缓存
        const cachedData = uni.getStorageSync('conversationsCache')
        if (!forceRefresh && cachedData && cachedData.timestamp && 
            (now - cachedData.timestamp < 30000) && cachedData.data.length > 0) {
          console.log('使用缓存的会话数据')
          this.conversations = cachedData.data
          this.updateFromConversations(cachedData.data)
          
          // 延迟获取最新数据
          setTimeout(() => {
            this._fetchAndUpdateConversations()
          }, 2000)
          
          return this.conversations
        }
        
        // 直接获取最新数据
        return await this._fetchAndUpdateConversations()
      } catch (error) {
        console.error('获取会话列表失败:', error)
        return this.conversations
      } finally {
        setTimeout(() => {
          this.isRefreshingUnread = false
        }, 1000)
      }
    },
    
    // 实际获取会话的方法
    async _fetchAndUpdateConversations() {
      try {
        const conversations = await getConversations()
        if (conversations) {
          this.updateFromConversations(conversations)
          
          // 更新缓存
          uni.setStorageSync('conversationsCache', {
            timestamp: Date.now(),
            data: conversations
          })
        }
        return conversations
      } catch (error) {
        console.error('获取会话列表错误:', error)
        throw error
      }
    },
    
    // 标记会话为已读
    async markConversationAsRead(type, targetId) {
      const key = `${type}_${targetId}`
      // 如果该会话有未读消息，才进行操作
      if (this.unreadMessagesByConversation[key]) {
        try {
          // 调用API标记已读
          await markConversationAsRead(type, targetId)
          
          console.log(`标记会话 ${type}:${targetId} 为已读`)
          
          // 更新本地状态
          this.unreadMessagesByConversation[key] = 0
          
          // 更新会话列表中的未读计数
          const conversation = this.conversations.find(
            item => item.type === type && item.targetId === targetId
          )
          
          if (conversation) {
            conversation.unreadCount = 0
          }
          
          // 记录最后已读时间
          this.lastReadTimes[key] = Date.now()
          
          // 重新计算总未读消息数
          this.recalculateTotalUnreadCount()
          
          return true
        } catch (error) {
          console.error('标记会话已读失败:', error)
          return false
        }
      }
      return true
    },
    
    // 收到新消息时的处理
    handleNewMessage(message) {
      if (!message || !message.type) return false
      
      try {
        const { type, data } = message
        
        // 私聊消息
        if (type === 'private_message' && data) {
          const { senderId, receiverId } = data
          const isFromMe = data.senderId === userInfo.id
          const conversationType = 'private'
          const targetId = isFromMe ? receiverId : senderId
          
          // 更新未读计数
          if (!isFromMe) {
            this._increaseUnreadCount(conversationType, targetId)
            
            // 显示通知
            if (this.notificationEnabled) {
              this._showNotification(data)
            }
          }
          
          // 更新对话列表
          this.fetchConversationsAndUpdateUnread()
          
          return true
        }
        
        // 群聊消息
        if (type === 'group_message' && data) {
          const { groupId, senderId } = data
          const isFromMe = data.senderId === userInfo.id
          const conversationType = 'group'
          
          // 更新未读计数
          if (!isFromMe) {
            this._increaseUnreadCount(conversationType, groupId)
            
            // 显示通知
            if (this.notificationEnabled) {
              this._showNotification(data)
            }
          }
          
          // 更新对话列表
          this.fetchConversationsAndUpdateUnread()
          
          return true
        }
      } catch (error) {
        console.error('处理新消息出错:', error)
      }
      
      return false
    },
    
    // 增加会话未读消息计数
    _increaseUnreadCount(type, targetId) {
      const key = `${type}_${targetId}`
      const currentCount = this.unreadMessagesByConversation[key] || 0
      this.unreadMessagesByConversation[key] = currentCount + 1
      
      // 更新会话列表中的未读计数
      const conversation = this.conversations.find(
        item => item.type === type && item.targetId === targetId
      )
      
      if (conversation) {
        conversation.unreadCount = (conversation.unreadCount || 0) + 1
      }
      
      // 重新计算总未读消息数
      this.recalculateTotalUnreadCount()
    },
    
    // 显示消息通知
    _showNotification(message) {
      try {
        const title = message.sender ? 
                    (message.sender.nickname || message.sender.username || '新消息') : 
                    '新消息'
                    
        const content = formatLastMessage(message)
        
        // 使用uni-app通知API
        uni.showToast({
          title: `${title}: ${content}`,
          icon: 'none',
          duration: 3000,
          position: 'top'
        })
        
        // 震动提醒
        uni.vibrateShort({
          success: function() {}
        })
      } catch (error) {
        console.error('显示通知失败:', error)
      }
    },
    
    // 切换通知状态
    toggleNotifications(enabled) {
      this.notificationEnabled = enabled
      // 保存设置到本地存储
      uni.setStorageSync('notificationEnabled', enabled)
    }
  }
})

// 格式化最后消息
function formatLastMessage(message) {
  if (!message) return '';
  
  if (message.contentType === 'text') {
    // 文本消息
    return message.content;
  } else if (message.contentType === 'image') {
    // 图片消息
    return '[图片]';
  } else if (message.contentType === 'voice') {
    // 语音消息
    return '[语音]';
  } else if (message.contentType === 'video') {
    // 视频消息
    return '[视频]';
  } else if (message.contentType === 'file') {
    // 文件消息
    return '[文件]';
  } else if (message.contentType === 'audio') {
    // 音频消息
    return '[音频]';
  } else {
    // 其他消息类型
    return '[消息]';
  }
}

// 格式化时间
function formatTime(timeString) {
  if (!timeString) return '';
  
  const now = new Date();
  const date = new Date(timeString);
  
  // 判断是否是今天
  const isToday = now.toDateString() === date.toDateString();
  
  // 判断是否是昨天
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = yesterday.toDateString() === date.toDateString();
  
  // 判断是否是本周
  const daysDiff = Math.floor((now - date) / (1000 * 60 * 60 * 24));
  const isThisWeek = daysDiff < 7;
  
  if (isToday) {
    // 今天，显示时间
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  } else if (isYesterday) {
    // 昨天
    return '昨天';
  } else if (isThisWeek) {
    // 本周，显示星期几
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return weekdays[date.getDay()];
  } else {
    // 其他日期
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
} 