import { getTotalUnreadMessageCount } from '@/api/message'
import { useUserStore } from '@/pinia/user'
import { useMessageStore } from '@/pinia/message'

/**
 * 消息通知工具类
 * 用于处理全局消息通知和未读消息数量
 */
class MessageNotification {
  constructor() {
    this.unreadCount = 0
    this.refreshInterval = null
    this.listeners = []
    this.notificationEnabled = true
    this.messageStore = null
    this.lastNotificationTime = 0
    this.pendingNotifications = []
    this.notificationQueue = []
    this.isProcessingQueue = false
    
    // 从本地存储中读取通知设置
    try {
      const enabled = uni.getStorageSync('notificationEnabled')
      this.notificationEnabled = enabled !== false // 默认开启
    } catch (error) {
      console.error('读取通知设置失败:', error)
    }
    
    // 使用防抖处理多条通知
    this.debounceTimer = null
  }

  /**
   * 初始化消息存储
   */
  initializeStore() {
    if (!this.messageStore) {
      try {
        this.messageStore = useMessageStore()
      } catch (error) {
        console.error('初始化消息存储失败:', error)
      }
    }
    return this.messageStore
  }

  /**
   * 开始轮询获取未读消息数
   * @param {number} interval - 轮询间隔，单位毫秒，默认60秒
   */
  startPolling(interval = 60000) {
    this.stopPolling() // 确保先停止已有的轮询
    
    // 立即执行一次
    this.refresh()

    // 设置定时刷新
    this.refreshInterval = setInterval(() => {
      this.refresh()
    }, interval)
    
    console.log('开始轮询未读消息数，间隔:', interval)
  }

  /**
   * 停止轮询
   */
  stopPolling() {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval)
      this.refreshInterval = null
      console.log('停止轮询未读消息数')
    }
  }

  /**
   * 获取当前用户ID
   * @private
   * @returns {string|null} 当前用户ID
   */
  getCurrentUserId() {
    try {
      const userStore = useUserStore()
      return userStore.userInfo?.id
    } catch (error) {
      console.error('获取当前用户ID失败:', error)
      return null
    }
  }

  /**
   * 刷新未读消息数量
   * @returns {Promise<number>} 未读消息数量
   */
  async refresh() {
    try {
      // 获取当前用户ID
      const currentUserId = this.getCurrentUserId()
      
      // 如果未登录，则不获取
      if (!currentUserId) {
        this.updateUnreadCount(0)
        return 0
      }
      
      // 尝试使用messageStore
      const messageStore = this.initializeStore()
      if (messageStore) {
        // 如果messageStore可用，则使用它获取未读消息数
        try {
          await messageStore.refreshTotalUnreadCount()
          this.unreadCount = messageStore.totalUnreadCount
          
          // 通知所有监听器
          this.notifyListeners()
          return this.unreadCount
        } catch (storeError) {
          console.error('从消息存储获取未读消息数失败:', storeError)
          // 失败时继续尝试API方式
        }
      }
      
      // 使用API方式获取未读消息总数
      const count = await getTotalUnreadMessageCount()
      
      // 更新未读数量
      this.updateUnreadCount(count || 0)
      
      return this.unreadCount
    } catch (error) {
      console.error('获取未读消息数量失败:', error)
      return this.unreadCount
    }
  }

  /**
   * 更新未读消息数
   * @param {number} count 未读消息数
   */
  updateUnreadCount(count) {
    // 只有当数量发生变化时才更新
    if (this.unreadCount !== count) {
      console.log('更新未读消息数:', count)
      this.unreadCount = count
      
      // 同步更新messageStore
      const messageStore = this.initializeStore()
      if (messageStore) {
        messageStore.updateTotalUnreadCount(count)
      }
      
      // 通知所有监听器
      this.notifyListeners()
    }
  }

  /**
   * 获取当前未读消息数量
   * @returns {number} 未读消息数量
   */
  getUnreadCount() {
    return this.unreadCount
  }

  /**
   * 添加未读消息数量变化监听器
   * @param {Function} listener - 监听器函数，参数为未读消息数量
   */
  addListener(listener) {
    if (typeof listener === 'function' && !this.listeners.includes(listener)) {
      this.listeners.push(listener)
    }
  }

  /**
   * 移除未读消息数量变化监听器
   * @param {Function} listener - 监听器函数
   */
  removeListener(listener) {
    const index = this.listeners.indexOf(listener)
    if (index !== -1) {
      this.listeners.splice(index, 1)
    }
  }

  /**
   * 清除所有监听器
   */
  clearListeners() {
    this.listeners = []
  }

  /**
   * 通知所有监听器
   */
  notifyListeners() {
    this.listeners.forEach(listener => {
      try {
        listener(this.unreadCount)
      } catch (error) {
        console.error('执行消息通知监听器出错:', error)
      }
    })
    
    // 同时发送uni-app事件，供tabBar等组件使用
    uni.$emit('unreadMessageCountChanged', this.unreadCount)
  }
  
  /**
   * 处理接收到的新消息
   * @param {Object} message - 收到的消息对象
   */
  handleNewMessage(message) {
    // 尝试使用messageStore处理
    const messageStore = this.initializeStore()
    if (messageStore) {
      const handled = messageStore.handleNewMessage(message)
      if (handled) {
        // 如果messageStore成功处理了消息，就不再继续处理
        return
      }
    }
    
    // 如果messageStore没有处理，使用本地方式处理
    // 更新未读消息数量
    this.updateUnreadCount(this.unreadCount + 1)
    
    // 显示消息通知
    if (this.notificationEnabled) {
      this.showMessageNotification(message)
    }
  }
  
  /**
   * 显示消息通知
   * @param {Object} message - 消息对象
   */
  showMessageNotification(message) {
    if (!message) return
    
    try {
      // 添加到通知队列
      this.notificationQueue.push(message)
      
      // 开始处理通知队列
      this.processNotificationQueue()
    } catch (error) {
      console.error('显示消息通知失败:', error)
    }
  }
  
  /**
   * 处理通知队列，确保通知按顺序显示且不重叠
   */
  processNotificationQueue() {
    // 如果正在处理队列，则直接返回
    if (this.isProcessingQueue) return
    
    this.isProcessingQueue = true
    
    const processNext = () => {
      if (this.notificationQueue.length === 0) {
        this.isProcessingQueue = false
        return
      }
      
      const message = this.notificationQueue.shift()
      
      // 准备通知内容
      const senderName = message.sender?.nickname || message.sender?.username || '新消息'
      let content = ''
      
      if (message.contentType === 'text') {
        content = message.content
      } else if (message.contentType === 'image') {
        content = '[图片]'
      } else if (message.contentType === 'voice' || message.contentType === 'audio') {
        content = '[语音]'
      } else if (message.contentType === 'video') {
        content = '[视频]'
      } else if (message.contentType === 'file') {
        content = '[文件]'
      } else {
        content = '[消息]'
      }
      
      // 显示通知
      uni.showToast({
        title: `${senderName}: ${content}`,
        icon: 'none',
        duration: 3000,
        position: 'top',
        success: () => {
          // 等通知显示完后再处理下一条
          setTimeout(processNext, 3200)
        },
        fail: () => {
          // 如果显示失败，立即处理下一条
          processNext()
        }
      })
      
      // 播放通知声音
      this.playNotificationSound()
      
      // 震动提醒
      uni.vibrateShort({
        success: function() {}
      })
    }
    
    // 开始处理第一条通知
    processNext()
  }
  
  /**
   * 播放通知声音
   */
  playNotificationSound() {
    try {
      const innerAudioContext = uni.createInnerAudioContext()
      innerAudioContext.src = '/static/sounds/notification.mp3'
      innerAudioContext.play()
    } catch (error) {
      console.error('播放通知声音失败:', error)
    }
  }
  
  /**
   * 设置是否启用消息通知
   * @param {boolean} enabled - 是否启用
   */
  setNotificationEnabled(enabled) {
    this.notificationEnabled = enabled
    
    // 同步更新到messageStore
    const messageStore = this.initializeStore()
    if (messageStore) {
      messageStore.toggleNotifications(enabled)
    } else {
      // 如果messageStore不可用，直接保存到本地存储
      uni.setStorageSync('notificationEnabled', enabled)
    }
  }
  
  /**
   * 获取通知启用状态
   * @returns {boolean} 是否启用通知
   */
  isNotificationEnabled() {
    return this.notificationEnabled
  }
}

// 单例模式
const messageNotification = new MessageNotification()

export default messageNotification 