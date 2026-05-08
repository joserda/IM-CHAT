<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useUserStore } from '@/pinia/user'
import { getTokenFromStorage } from '@/utils/auth'
import { 
  sendPrivateMessage, 
  getPrivateMessageHistory, 
  sendGroupMessage, 
  getGroupMessageHistory,
  markPrivateMessagesAsRead,
  markGroupMessagesAsRead,
  sendPrivateFileMessage,
  sendGroupFileMessage
} from '@/api/message'
import { updatePrivateConversation, updateGroupConversation } from '@/api/conversation'
import websocketClient from '@/utils/websocket'
import { getFullImageUrl } from '@/config/file-config'
import { baseUrl } from '@/utils/request'
import messageNotification from '@/utils/message-notification'
import { getUserById } from '@/api/user'

// 获取路由参数 (使用uni-app的方式获取参数)
const targetId = ref('')
const targetName = ref('')
const avatar = ref('')
const type = ref('private') // 默认为私聊
const conversationType = ref('private') // 'private' 或 'group'

const targetInfo = reactive({
  id: '',
  name: '聊天',
  avatar: '/static/default-avatar.png'
})

// 用户信息
const userStore = useUserStore()
const currentUser = computed(() => userStore.userInfo)

// 消息列表
const messageList = ref([])
const lastMessageId = ref(null)
const hasMore = ref(true)
const isLoading = ref(true)
const isLoadingMore = ref(false)
const isWebSocketConnected = ref(false)
const refreshIntervalId = ref(null) // 定时刷新的间隔ID
const lastReceivedMessageIds = ref(new Set()) // 用于跟踪已接收的消息ID
const scrollTop = ref(0) // 滚动位置

// 输入框内容
const messageContent = ref('')
const sending = ref(false)

// 表情包相关
const showEmojiPicker = ref(false)
const emojis = ref([
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃',
  '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙',
  '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔',
  '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '🤥',
  '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮',
  '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓',
  '👋', '👌', '✌️', '🤞', '🤟', '🤘', '👍', '👎', '👏', '🙏'
])

// 文件上传相关
const fileInputRef = ref(null)
const showFileOptions = ref(false)
const isUploading = ref(false)
const uploadProgress = ref(0)

// 标志是否正在自动滚动，避免自动滚动时被用户滚动覆盖
const isAutoScrolling = ref(false);

// 用户头像缓存
const userAvatarCache = reactive({});

// 获取用户头像
const fetchUserAvatar = async (userId) => {
  if (!userId) return null;
  
  // 如果已经在缓存中，直接返回
  if (userAvatarCache[userId]) {
    return userAvatarCache[userId];
  }
  
  try {
    // 从API获取用户信息
    const userInfo = await getUserById(userId);
    if (userInfo && userInfo.avatarUrl) {
      // 存入缓存
      userAvatarCache[userId] = userInfo.avatarUrl;
      return userInfo.avatarUrl;
    }
    return null;
  } catch (error) {
    console.error(`获取用户(ID=${userId})头像失败:`, error);
    return null;
  }
}

// 处理返回按钮点击
const handleBack = () => {
  console.log('返回按钮点击')
  uni.navigateBack({
    delta: 1,
    fail: (err) => {
      console.error('返回失败:', err)
      // 如果navigateBack失败，尝试跳转到消息列表页
      uni.switchTab({
        url: '/pages/message-list/message-list'
      })
    }
  })
}

// 检查登录状态
const checkLoginStatus = () => {
  const hasToken = !!getTokenFromStorage()
  return hasToken
}

// 标记消息为已读
const markMessagesAsRead = async () => {
  try {
    if (conversationType.value === 'private') {
      await markPrivateMessagesAsRead(targetInfo.id)
    } else {
      await markGroupMessagesAsRead(targetInfo.id)
    }
    console.log('标记消息已读成功')
    
    // 更新全局未读消息计数
    messageNotification.refresh()
  } catch (error) {
    console.error('标记消息已读失败:', error)
    // 尽管失败，但不影响用户体验，不显示错误提示
  }
}

// 初始化聊天记录
const initMessages = async () => {
  try {
    isLoading.value = true
    
    if (!checkLoginStatus()) {
      console.log('用户未登录，无法获取聊天记录')
      isLoading.value = false
      return
    }

    // 标记会话已读
    await markMessagesAsRead()
    
    // 获取聊天记录
    let result
    if (conversationType.value === 'private') {
      result = await getPrivateMessageHistory(targetInfo.id)
    } else {
      result = await getGroupMessageHistory(targetInfo.id)
    }
    
    if (result && result.length > 0) {
      // 创建消息ID集合
      const messageIds = new Set(result.map(msg => msg.id))
      
      // 检查是否有重复消息 (通过 Set 的大小与数组长度比较)
      if (messageIds.size !== result.length) {
        console.warn('检测到重复消息，去重处理中...')
        // 使用 Map 去重，保留最新的
        const uniqueMessages = new Map()
        result.forEach(msg => uniqueMessages.set(msg.id, msg))
        result = Array.from(uniqueMessages.values())
      }
      
      // 处理所有消息中的发送者头像
      const avatarPromises = result.map(async (msg) => {
        // 确保当前用户头像
        if (isCurrentUser(msg.senderId) && currentUser.value && currentUser.value.avatarUrl) {
          msg.senderAvatar = currentUser.value.avatarUrl;
        }
        // 对于其他用户，根据senderId获取头像
        else {
          // 先尝试从sender对象获取
          if (msg.sender && msg.sender.avatarUrl) {
            msg.senderAvatar = msg.sender.avatarUrl;
          } 
          // 如果没有sender对象或无avatarUrl，则通过API获取
          else if (msg.senderId) {
            const avatarUrl = await fetchUserAvatar(msg.senderId);
            if (avatarUrl) {
              msg.senderAvatar = avatarUrl;
            }
          }
        }
        // 记录日志以便调试
        console.log(`处理消息ID: ${msg.id}, 发送者: ${msg.senderId}, 头像: ${msg.senderAvatar || '无'}`);
      });
      
      // 等待所有头像加载完成
      await Promise.all(avatarPromises);
      
      // 更新已接收消息ID集合
      result.forEach(msg => lastReceivedMessageIds.value.add(msg.id))
      
      // 反转消息顺序，使最新的消息显示在底部
      messageList.value = result.reverse()
      lastMessageId.value = result[0].id
      hasMore.value = true
    } else {
      messageList.value = []
      hasMore.value = false
    }
    
    console.log('获取聊天记录成功', messageList.value)
    
    // 使用多阶段延时滚动，确保无论DOM渲染速度如何都能滚动到底部
    setTimeout(scrollToBottom, 100)
    setTimeout(scrollToBottom, 300)
    setTimeout(scrollToBottom, 500)
  } catch (error) {
    console.error('获取聊天记录失败:', error)
    uni.showToast({
      title: '获取聊天记录失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 处理WebSocket消息
const handleWebSocketMessage = async (message) => {
  console.log('收到WebSocket消息:', message)
  
  // 根据消息类型处理
  if (message.type === 'private_message' && conversationType.value === 'private') {
    // 收到私聊消息，判断是否是当前会话的消息
    const msgData = message.data
    if ((msgData.senderId === targetInfo.id && msgData.receiverId === currentUser.value.id) || 
        (msgData.receiverId === targetInfo.id && msgData.senderId === currentUser.value.id)) {
      
      // 检查消息是否已在集合中（防止重复添加）
      if (!lastReceivedMessageIds.value.has(msgData.id)) {
        // 将消息ID添加到集合中
        lastReceivedMessageIds.value.add(msgData.id)
        
        // 确保发送者头像
        if (isCurrentUser(msgData.senderId) && currentUser.value && currentUser.value.avatarUrl) {
          msgData.senderAvatar = currentUser.value.avatarUrl;
        } else if (msgData.sender && msgData.sender.avatarUrl) {
          msgData.senderAvatar = msgData.sender.avatarUrl;
        } else if (msgData.senderId) {
          // 通过API获取头像
          const avatarUrl = await fetchUserAvatar(msgData.senderId);
          if (avatarUrl) {
            msgData.senderAvatar = avatarUrl;
          }
        }
        
        // 将新消息添加到消息列表
        messageList.value.push(msgData)
        
        // 标记消息已读
        markMessagesAsRead()
        
        // 滚动到底部
        setTimeout(scrollToBottom, 100)
      } else {
        console.log('消息已存在，跳过添加', msgData.id)
      }
    }
  } else if (message.type === 'group_message' && conversationType.value === 'group') {
    // 收到群聊消息，判断是否是当前群组的消息
    const msgData = message.data
    if (msgData.groupId === targetInfo.id) {
      // 检查消息是否已在集合中（防止重复添加）
      if (!lastReceivedMessageIds.value.has(msgData.id)) {
        // 将消息ID添加到集合中
        lastReceivedMessageIds.value.add(msgData.id)
        
        // 确保发送者头像
        if (isCurrentUser(msgData.senderId) && currentUser.value && currentUser.value.avatarUrl) {
          msgData.senderAvatar = currentUser.value.avatarUrl;
        } else if (msgData.sender && msgData.sender.avatarUrl) {
          msgData.senderAvatar = msgData.sender.avatarUrl;
        } else if (msgData.senderId) {
          // 通过API获取头像
          const avatarUrl = await fetchUserAvatar(msgData.senderId);
          if (avatarUrl) {
            msgData.senderAvatar = avatarUrl;
          }
        }
        
        // 将新消息添加到消息列表
        messageList.value.push(msgData)
        
        // 标记消息已读
        markMessagesAsRead()
        
        // 滚动到底部
        setTimeout(scrollToBottom, 100)
      } else {
        console.log('消息已存在，跳过添加', msgData.id)
      }
    }
  }
}

// 处理WebSocket连接状态
const handleConnectionChange = (isConnected) => {
  isWebSocketConnected.value = isConnected
  console.log('WebSocket连接状态:', isConnected ? '已连接' : '已断开')
}

// 初始化WebSocket连接
const initWebSocket = () => {
  if (checkLoginStatus()) {
    // 连接WebSocket
    websocketClient.connect()
    
    // 添加消息监听
    websocketClient.addMessageListener(handleWebSocketMessage)
    
    // 添加连接状态监听
    websocketClient.addConnectionListener(handleConnectionChange)
  }
}

// 加载更多聊天记录
const loadMoreMessages = async () => {
  if (!hasMore.value || isLoadingMore.value) return
  
  try {
    isLoadingMore.value = true
    
    let result
    if (conversationType.value === 'private') {
      result = await getPrivateMessageHistory(targetInfo.id, lastMessageId.value)
    } else {
      result = await getGroupMessageHistory(targetInfo.id, lastMessageId.value)
    }
    
    if (result && result.length > 0) {
      // 处理所有消息中的发送者头像
      const avatarPromises = result.map(async (msg) => {
        // 确保当前用户头像
        if (isCurrentUser(msg.senderId) && currentUser.value && currentUser.value.avatarUrl) {
          msg.senderAvatar = currentUser.value.avatarUrl;
        }
        // 对于其他用户，根据senderId获取头像
        else {
          // 先尝试从sender对象获取
          if (msg.sender && msg.sender.avatarUrl) {
            msg.senderAvatar = msg.sender.avatarUrl;
          } 
          // 如果没有sender对象或无avatarUrl，则通过API获取
          else if (msg.senderId) {
            const avatarUrl = await fetchUserAvatar(msg.senderId);
            if (avatarUrl) {
              msg.senderAvatar = avatarUrl;
            }
          }
        }
      });
      
      // 等待所有头像加载完成
      await Promise.all(avatarPromises);
      
      // 将旧消息添加到列表顶部
      messageList.value = [...result.reverse(), ...messageList.value]
      lastMessageId.value = result[0].id
    } else {
      hasMore.value = false
    }
  } catch (error) {
    console.error('加载更多聊天记录失败:', error)
    uni.showToast({
      title: '加载更多失败',
      icon: 'none'
    })
  } finally {
    isLoadingMore.value = false
  }
}

// 开始定时刷新
const startRefreshInterval = () => {
  if (refreshIntervalId.value) {
    clearInterval(refreshIntervalId.value)
  }
  
  refreshIntervalId.value = setInterval(() => {
    // 如果WebSocket未连接，尝试重新获取消息
    if (!isWebSocketConnected.value) {
      console.log('WebSocket未连接，尝试刷新消息')
      initMessages()
    }
  }, 10000) // 每10秒检查一次
}

// 发送消息
const sendMessage = async () => {
  if (!messageContent.value.trim()) {
    return
  }
  
  if (!checkLoginStatus()) {
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
    return
  }
  
  try {
    sending.value = true
    const content = messageContent.value
    const contentType = 'text'
    
    // 清空输入框
    const messageToSend = messageContent.value
    messageContent.value = ''
    
    // 生成唯一的临时ID
    const tempId = 'temp-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9)
    
    // 添加临时消息到列表，提供即时反馈
    const tempMessage = {
      id: tempId,
      senderId: currentUser.value.id,
      receiverId: conversationType.value === 'private' ? targetInfo.id : null,
      groupId: conversationType.value === 'group' ? targetInfo.id : null,
      content: messageToSend,
      contentType,
      sentAt: new Date().toISOString(),
      sending: true
    }
    messageList.value.push(tempMessage)
    
    // 滚动到底部
    scrollToBottom()
    
    let result
    if (conversationType.value === 'private') {
      result = await sendPrivateMessage(targetInfo.id, messageToSend, contentType)
    } else {
      result = await sendGroupMessage(targetInfo.id, messageToSend, contentType)
    }
    
    // 收到响应后更新临时消息状态
    const index = messageList.value.findIndex(msg => msg.id === tempId)
    if (index !== -1) {
      // 更新已接收消息ID集合（确保响应中的消息ID被记录）
      lastReceivedMessageIds.value.add(result.id)
      
      messageList.value.splice(index, 1, {
        ...result,
        sending: false
      })
    }
    
    // 手动更新会话
    try {
      if (conversationType.value === 'private') {
        await updatePrivateConversation(targetInfo.id, result.id)
      } else {
        await updateGroupConversation(targetInfo.id, result.id)
      }
      console.log('会话更新成功')
    } catch (err) {
      console.error('会话更新失败:', err)
      // 这里我们不需要阻止消息发送流程，所以只记录错误
    }
    
    console.log('发送消息成功', result)
  } catch (error) {
    console.error('发送消息失败:', error)
    uni.showToast({
      title: '发送失败',
      icon: 'none'
    })
    
    // 更新临时消息状态为发送失败
    const index = messageList.value.findIndex(msg => msg.sending === true)
    if (index !== -1) {
      messageList.value[index].sending = false
      messageList.value[index].failed = true
    }
  } finally {
    sending.value = false
  }
}

// 重发失败的消息
const resendMessage = async (message, index) => {
  try {
    // 更新消息状态
    messageList.value[index].sending = true
    messageList.value[index].failed = false
    
    const content = message.content
    const contentType = message.contentType
    
    let result
    if (conversationType.value === 'private') {
      result = await sendPrivateMessage(targetInfo.id, content, contentType)
    } else {
      result = await sendGroupMessage(targetInfo.id, content, contentType)
    }
    
    // 成功后更新消息
    messageList.value.splice(index, 1, {
      ...result,
      sending: false,
      failed: false
    })
    
    console.log('重发消息成功', result)
  } catch (error) {
    console.error('重发消息失败:', error)
    
    // 更新为失败状态
    messageList.value[index].sending = false
    messageList.value[index].failed = true
    
    uni.showToast({
      title: '重发失败',
      icon: 'none'
    })
  }
}

// 处理发送按钮点击
const handleSend = () => {
  sendMessage()
}

// 处理输入框回车
const handleKeyDown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    sendMessage()
  }
}

// 滚动到底部
const scrollToBottom = () => {
  try {
    // 标记为自动滚动状态
    isAutoScrolling.value = true;
    
    // 设置一个超大的滚动值确保滚动到底部
    scrollTop.value = 999999999;
    
    // 如果有消息，使用scroll-into-view滚动到最后一条消息
    if (messageList.value.length > 0) {
      const lastMessageId = messageList.value[messageList.value.length - 1].id;
      
      // 使用nextTick确保DOM已更新
      nextTick(() => {
        // 使用uni-app的createSelectorQuery获取最后一条消息元素
        const query = uni.createSelectorQuery();
        query.select(`#msg-${lastMessageId}`).boundingClientRect();
        query.selectViewport().scrollOffset();
        query.exec((res) => {
          if (res && res[0]) {
            console.log('滚动到底部，最后一条消息:', lastMessageId);
            
            // 再次确保滚动到底部，双保险
            setTimeout(() => {
              scrollTop.value = 999999999;
              isAutoScrolling.value = false;
            }, 100);
          } else {
            console.warn('未找到最后一条消息元素');
            isAutoScrolling.value = false;
          }
        });
      });
    } else {
      // 如果没有消息，直接标记滚动完成
      setTimeout(() => {
        isAutoScrolling.value = false;
      }, 100);
    }
  } catch (error) {
    console.error('滚动到底部失败:', error);
    isAutoScrolling.value = false;
  }
}

// 检查是否是当前用户发送的消息
const isCurrentUser = (senderId) => {
  return currentUser.value && senderId === currentUser.value.id
}

// 获取头像完整URL
const getAvatarUrl = (url) => {
  if (!url) return '/static/default-avatar.png'
  if (url.startsWith('http')) return url
  return getFullImageUrl(url, baseUrl)
}

// 点击表情按钮
const toggleEmojiPicker = () => {
  showEmojiPicker.value = !showEmojiPicker.value
}

// 选择表情
const selectEmoji = (emoji) => {
  messageContent.value += emoji
}

// 点击页面其他区域关闭表情选择器
const closeEmojiPicker = () => {
  showEmojiPicker.value = false
}

// 处理右上角点击，跳转到对应设置页面
const navigateToSettings = () => {
  if (conversationType.value === 'private') {
    // 跳转到好友设置页
    uni.navigateTo({
      url: `/pages/friend-setting/friend-setting?id=${targetInfo.id}`
    })
  } else if (conversationType.value === 'group') {
    // 跳转到群组设置页
    uni.navigateTo({
      url: `/pages/group-setting/group-setting?id=${targetInfo.id}`
    })
  }
}

// 处理头像点击事件
const handleAvatarClick = (senderId) => {
  if (isCurrentUser(senderId)) {
    // 点击自己头像，跳转到个人设置页
    uni.navigateTo({
      url: '/pages/me/me'
    })
  } else if (conversationType.value === 'private') {
    // 点击私聊对方头像，跳转到好友设置页
    uni.navigateTo({
      url: `/pages/friend-setting/friend-setting?id=${targetInfo.id}`
    })
  } else if (conversationType.value === 'group') {
    // 点击群聊中他人头像，需要跳转到该群成员的好友设置页
    uni.navigateTo({
      url: `/pages/friend-setting/friend-setting?id=${senderId}`
    })
  }
}

// 显示文件选项面板
const toggleFileOptions = () => {
  showFileOptions.value = !showFileOptions.value
  if (showFileOptions.value) {
    showEmojiPicker.value = false // 确保表情选择器关闭
  }
}

// 点击文件上传按钮，触发文件选择
const triggerFileUpload = () => {
  fileInputRef.value.click()
}

// 处理文件选择
const handleFileSelect = (event) => {
  // 在Web环境下处理
  // #ifdef H5
  const files = event.target.files
  if (!files || files.length === 0) return
  
  const file = files[0]
  uploadFile(file)
  
  // 重置输入，以便能够选择相同的文件
  event.target.value = ''
  // #endif
}

// 选择并上传图片
const chooseAndUploadImage = async () => {
  try {
    showFileOptions.value = false
    
    uni.showLoading({
      title: '准备上传...',
      mask: true
    })
    
    uni.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        if (!res.tempFilePaths || !res.tempFilePaths.length) {
          uni.hideLoading()
          return
        }
        
        const filePath = res.tempFilePaths[0]
        const tempFile = res.tempFiles[0]
        
        // 创建适用于上传的文件对象
        const fileName = tempFile?.name || filePath.split('/').pop() || 'image.jpg'
        
        // 对于APP环境，使用特殊的文件对象
        // #ifdef APP-PLUS
        const file = {
          path: filePath,
          name: fileName,
          type: tempFile?.type || 'image/jpeg',
          size: tempFile?.size || 0,
          _isUniAppFile: true
        }
        
        uploadFile(file)
        // #endif
        
        // 对于非APP环境，使用标准方式处理
        // #ifndef APP-PLUS
        try {
          const response = await fetch(filePath)
          const blob = await response.blob()
          const file = new File([blob], fileName, { type: tempFile?.type || 'image/jpeg' })
          uploadFile(file)
        } catch (error) {
          console.error('获取图片文件失败:', error)
          uni.hideLoading()
          uni.showToast({
            title: '图片处理失败',
            icon: 'none'
          })
        }
        // #endif
      },
      fail: (err) => {
        console.error('选择图片失败:', err)
        uni.hideLoading()
      }
    })
  } catch (error) {
    console.error('选择图片出错:', error)
    uni.hideLoading()
    uni.showToast({
      title: '选择图片失败',
      icon: 'none'
    })
  }
}

// 选择并上传视频
const chooseAndUploadVideo = async () => {
  try {
    showFileOptions.value = false
    
    uni.showLoading({
      title: '准备上传...',
      mask: true
    })
    
    uni.chooseVideo({
      sourceType: ['album', 'camera'],
      compressed: true,
      maxDuration: 60,
      camera: 'back',
      success: async (res) => {
        const filePath = res.tempFilePath
        
        // 创建适用于上传的文件对象
        const fileName = `video_${Date.now()}.mp4`
        
        // 对于APP环境，使用特殊的文件对象
        // #ifdef APP-PLUS
        const file = {
          path: filePath,
          name: fileName,
          type: 'video/mp4',
          size: res.size || 0,
          _isUniAppFile: true
        }
        
        uploadFile(file)
        // #endif
        
        // 对于非APP环境，使用标准方式处理
        // #ifndef APP-PLUS
        try {
          const response = await fetch(filePath)
          const blob = await response.blob()
          const file = new File([blob], fileName, { type: 'video/mp4' })
          uploadFile(file)
        } catch (error) {
          console.error('获取视频文件失败:', error)
          uni.hideLoading()
          uni.showToast({
            title: '视频处理失败',
            icon: 'none'
          })
        }
        // #endif
      },
      fail: (err) => {
        console.error('选择视频失败:', err)
        uni.hideLoading()
      }
    })
  } catch (error) {
    console.error('选择视频出错:', error)
    uni.hideLoading()
    uni.showToast({
      title: '选择视频失败',
      icon: 'none'
    })
  }
}

// 上传文件
const uploadFile = async (file) => {
  if (!checkLoginStatus()) {
    uni.hideLoading()
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
    return
  }
  
  try {
    isUploading.value = true
    uploadProgress.value = 0
    
    const fileName = file.name
    
    // 根据文件类型确定文件图标和展示方式
    const fileType = getFileType(file)
    console.log(`上传文件类型: ${fileType}, 文件名: ${fileName}`)
    
    // 为了提供即时反馈，先添加一个临时消息
    const tempId = 'temp-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9)
    const tempMessage = {
      id: tempId,
      senderId: currentUser.value.id,
      receiverId: conversationType.value === 'private' ? targetInfo.id : null,
      groupId: conversationType.value === 'group' ? targetInfo.id : null,
      content: fileName,
      contentType: fileType,
      sending: true,
      fileUrl: null, // 暂时为空，上传成功后会更新
      sentAt: new Date().toISOString()
    }
    
    messageList.value.push(tempMessage)
    scrollToBottom()
    
    // 更新上传进度
    const updateProgressInterval = setInterval(() => {
      if (uploadProgress.value < 90) {
        uploadProgress.value += Math.random() * 10;
      }
    }, 300);
    
    let result;
    try {
      // 执行实际的文件上传
      if (conversationType.value === 'private') {
        result = await sendPrivateFileMessage(targetInfo.id, file, fileName);
      } else {
        result = await sendGroupFileMessage(targetInfo.id, file, fileName);
      }
      
      uni.hideLoading();
      
      // 停止进度条更新
      clearInterval(updateProgressInterval);
      uploadProgress.value = 100;
      
      // 收到响应后更新临时消息状态
      const index = messageList.value.findIndex(msg => msg.id === tempId);
      if (index !== -1) {
        // 更新已接收消息ID集合（确保响应中的消息ID被记录）
        lastReceivedMessageIds.value.add(result.id);
        
        // 替换临时消息为服务器返回的消息
        messageList.value.splice(index, 1, {
          ...result,
          sending: false
        });
      }
      
      // 手动更新会话
      try {
        if (conversationType.value === 'private') {
          await updatePrivateConversation(targetInfo.id, result.id);
        } else {
          await updateGroupConversation(targetInfo.id, result.id);
        }
        console.log('文件发送成功，会话更新成功');
      } catch (err) {
        console.error('会话更新失败:', err);
      }
      
      uni.showToast({
        title: '发送成功',
        icon: 'success'
      });
    } catch (error) {
      uni.hideLoading();
      clearInterval(updateProgressInterval);
      
      console.error('文件上传失败:', error);
      uni.showToast({
        title: '文件上传失败',
        icon: 'none'
      });
      
      // 更新临时消息状态为发送失败
      const index = messageList.value.findIndex(msg => msg.id === tempId);
      if (index !== -1) {
        messageList.value[index].sending = false;
        messageList.value[index].failed = true;
      }
    }
  } catch (error) {
    uni.hideLoading();
    console.error('文件处理失败:', error);
    uni.showToast({
      title: '文件处理失败',
      icon: 'none'
    });
  } finally {
    isUploading.value = false;
    uploadProgress.value = 0;
    showFileOptions.value = false;
  }
}

// 获取文件类型
const getFileType = (file) => {
  const type = file.type
  if (!type) return 'file'
  
  if (type.startsWith('image/')) {
    return 'image'
  } else if (type.startsWith('audio/')) {
    return 'audio'
  } else if (type.startsWith('video/')) {
    return 'video'
  } else {
    return 'file'
  }
}

// 处理文件消息预览
const previewFile = (message) => {
  console.log('准备预览文件, 消息数据:', message);
  
  if (!message.fileUrl) {
    console.error('文件URL不存在:', message);
    uni.showToast({
      title: '文件不存在或正在上传中',
      icon: 'none'
    })
    return
  }
  
  try {
    // 直接使用 fileUrl，不再做额外处理
    const url = message.fileUrl;
    console.log('文件预览完整URL:', url);
    
    if (!url) {
      console.error('处理文件URL失败');
      uni.showToast({
        title: '无法预览文件，URL无效',
        icon: 'none'
      });
      return;
    }
    
    // 根据内容类型处理文件预览
    if (message.contentType === 'image') {
      // 图片预览
      console.log('预览图片:', url);
      uni.previewImage({
        urls: [url],
        current: url,
        success: () => {
          console.log('图片预览成功');
        },
        fail: (err) => {
          console.error('图片预览失败:', err);
          // 失败时展示更详细的错误信息
          uni.showToast({
            title: '图片预览失败，将在浏览器中打开',
            icon: 'none'
          });
          // 如果预览失败，尝试在新窗口打开
          setTimeout(() => {
            window.open(url, '_blank');
          }, 1500);
        }
      });
    } else if (message.contentType === 'video') {
      // 视频预览
      console.log('预览视频:', url);
      uni.showLoading({
        title: '准备视频...'
      });
      
      // 先检查URL是否可访问
      fetch(url, { method: 'HEAD' }).then(response => {
        uni.hideLoading();
        if (response.ok) {
          // 如果URL可访问，再进行预览
          uni.navigateTo({
            url: `/pages/media-viewer/media-viewer?type=video&url=${encodeURIComponent(url)}&title=${encodeURIComponent(message.content)}`,
            fail: (err) => {
              console.error('打开视频预览页面失败:', err);
              uni.showToast({
                title: '使用浏览器打开视频',
                icon: 'none'
              });
              // 如果导航失败，尝试在新窗口打开
              setTimeout(() => {
                window.open(url, '_blank');
              }, 1000);
            }
          });
        } else {
          console.error('视频URL不可访问:', response.status);
          uni.showToast({
            title: '视频不可访问，将在浏览器中打开',
            icon: 'none'
          });
          setTimeout(() => {
            window.open(url, '_blank');
          }, 1500);
        }
      }).catch(error => {
        uni.hideLoading();
        console.error('检查视频URL时出错:', error);
        // 出错时直接在浏览器中打开
        window.open(url, '_blank');
      });
    } else if (message.contentType === 'audio') {
      // 音频预览
      console.log('预览音频:', url);
      uni.navigateTo({
        url: `/pages/media-viewer/media-viewer?type=audio&url=${encodeURIComponent(url)}&title=${encodeURIComponent(message.content)}`,
        fail: (err) => {
          console.error('打开音频预览页面失败:', err);
          // 如果导航失败，尝试在新窗口打开
          window.open(url, '_blank');
        }
      });
    } else {
      // 文件下载
      console.log('下载文件:', url);
      uni.showLoading({
        title: '准备下载...'
      });
      
      try {
        // 创建一个隐藏的a标签来下载
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = message.content || '文件';  // 使用消息内容作为文件名
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        setTimeout(() => {
          uni.hideLoading();
          uni.showToast({
            title: '下载已开始',
            icon: 'success'
          });
        }, 500);
      } catch (error) {
        console.error('文件下载失败:', error);
        uni.hideLoading();
        uni.showToast({
          title: '下载失败，正在尝试在浏览器中打开',
          icon: 'none'
        });
        
        // 回退方案：直接在新窗口打开
        setTimeout(() => {
          window.open(url, '_blank');
        }, 1500);
      }
    }
  } catch (error) {
    console.error('处理文件预览时出错:', error);
    uni.showToast({
      title: '文件预览失败，请重试',
      icon: 'none'
    });
  }
}

// 处理滚动事件
const onScroll = (e) => {
  // 保存当前滚动位置，避免滚动位置意外重置
  if (e.detail && typeof e.detail.scrollTop !== 'undefined') {
    // 只在用户手动滚动时更新scrollTop值，避免与自动滚动冲突
    if (!isAutoScrolling.value) {
      scrollTop.value = e.detail.scrollTop;
    }
  }
}

// 页面加载完成后初始化
onMounted(() => {
  // 获取路由参数
  const pages = getCurrentPages()
  const page = pages[pages.length - 1]
  const options = page.$page ? page.$page.options : page.options
  
  targetId.value = options.targetId || ''
  targetName.value = options.targetName || '聊天'
  avatar.value = decodeURIComponent(options.avatar || '/static/default-avatar.png')
  type.value = options.type || 'private'
  conversationType.value = type.value
  
  // 更新目标信息
  targetInfo.id = targetId.value
  targetInfo.name = targetName.value
  targetInfo.avatar = avatar.value
  
  console.log('聊天对象信息:', targetInfo)
  
  // 初始化已接收消息ID集合
  lastReceivedMessageIds.value = new Set()
  
  // 初始化WebSocket连接
  initWebSocket()
  
  // 初始化消息列表
  initMessages()
  
  // 开始定时刷新
  startRefreshInterval()
  
  // 监听键盘事件
  window.addEventListener('keydown', handleKeyDown)
  
  // 定时记录用户头像缓存状态
  const checkCacheTimer = setInterval(() => {
    console.log('用户头像缓存内容:', Object.keys(userAvatarCache).length, '个用户');
    if (Object.keys(userAvatarCache).length > 0) {
      console.log('头像缓存样例:', 
        Object.keys(userAvatarCache)[0], 
        userAvatarCache[Object.keys(userAvatarCache)[0]]);
    }
  }, 5000);
  
  // 保存定时器引用，以便在卸载时清除
  window.chatCacheTimer = checkCacheTimer;
  
  // 确保滚动到底部（延时执行以确保DOM已渲染）
  setTimeout(scrollToBottom, 600);
  setTimeout(scrollToBottom, 1000);
})

onUnmounted(() => {
  // 清理WebSocket监听器
  if (checkLoginStatus()) {
    websocketClient.removeMessageListener(handleWebSocketMessage)
    websocketClient.removeConnectionListener(handleConnectionChange)
  }
  
  // 清理定时刷新
  if (refreshIntervalId.value) {
    clearInterval(refreshIntervalId.value)
  }
  
  // 清理头像缓存定时器
  if (window.chatCacheTimer) {
    clearInterval(window.chatCacheTimer)
  }
  
  // 清理键盘事件监听
  window.removeEventListener('keydown', handleKeyDown)
})

// 格式化消息时间
const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

// 定义页面生命周期钩子
defineExpose({
  onNavigationBarButtonTap() {
    // 导航栏按钮点击，例如返回按钮
  },
  onShow() {
    // 页面显示时刷新数据
    if (checkLoginStatus()) {
      // 刷新消息列表
      initMessages()
      
      // 如果WebSocket未连接，重新连接
      if (!isWebSocketConnected.value) {
        initWebSocket()
      }
      
      // 确保滚动到底部
      setTimeout(scrollToBottom, 200);
      setTimeout(scrollToBottom, 500);
    }
  },
  onPullDownRefresh() {
    // 下拉刷新，重新加载消息
    initMessages().then(() => {
      uni.stopPullDownRefresh()
    })
  }
})
</script>

<template>
  <view class="chat-container" @tap="closeEmojiPicker">
    <!-- 顶部导航栏 -->
    <view class="navbar">
      <view class="back-btn" @tap="handleBack">
        <text class="iconfont fa-icon">&#xf053;</text>
      </view>
      <view class="title">{{ targetInfo.name }}</view>
      <view class="options-btn" @tap="navigateToSettings">
        <text class="iconfont fa-icon">&#xf142;</text>
      </view>
    </view>
    
    <!-- 消息区域 -->
    <scroll-view 
      class="messages-container" 
      scroll-y 
      :scroll-top="scrollTop"
      @scrolltoupper="loadMoreMessages"
      upper-threshold="50"
      @scroll="onScroll"
      scroll-with-animation
      show-scrollbar="false"
      scroll-anchoring
      enhanced
      :scroll-into-view="'msg-' + (messageList.length > 0 ? messageList[messageList.length-1].id : '')"
    >
      <!-- 加载更多提示 -->
      <view class="load-more" v-if="hasMore">
        <text v-if="isLoadingMore">加载中...</text>
        <text v-else @tap="loadMoreMessages">加载更多</text>
      </view>
      
      <!-- 消息列表 -->
      <view class="messages">
        <view 
          class="message-wrapper" 
          v-for="(message, index) in messageList" 
          :key="message.id"
          :id="`msg-${message.id}`"
        >
          <view class="message" :class="isCurrentUser(message.senderId) ? 'right' : 'left'">
            <image 
              :src="getAvatarUrl(isCurrentUser(message.senderId) 
                    ? currentUser?.avatarUrl 
                    : (message.senderAvatar || (message.sender && message.sender.avatarUrl)))"
              class="avatar"
              mode="aspectFill"
              @tap.stop="handleAvatarClick(message.senderId)"
            />
            <view class="content">
              <view v-if="conversationType === 'group' && !isCurrentUser(message.senderId)" class="sender-name">
                {{ message.sender ? (message.sender.nickname || message.sender.username) : '用户' }}
              </view>
              
              <!-- 文本消息 -->
              <view v-if="message.contentType === 'text'" class="bubble-container" :class="isCurrentUser(message.senderId) ? 'right' : 'left'">
                <view class="bubble" :class="isCurrentUser(message.senderId) ? 'right' : 'left'">
                  <text class="message-text">{{ message.content }}</text>
                </view>
                <view class="message-status" v-if="isCurrentUser(message.senderId)">
                  <text v-if="message.sending" class="status sending">发送中</text>
                  <text v-else-if="message.failed" class="status failed" @tap.stop="resendMessage(message, index)">发送失败，点击重试</text>
                  <text v-else class="time">{{ formatTime(message.sentAt) }}</text>
                </view>
              </view>
              
              <!-- 图片消息 -->
              <view v-else-if="message.contentType === 'image'" class="image-message" @tap="previewFile(message)">
                <view class="image-container">
                  <image 
                    v-if="message.fileUrl"
                    class="message-image" 
                    :src="message.fileUrl"
                    mode="widthFix" 
                    :class="{ 'uploading': message.sending }"
                    @error="(e) => { e.target.classList.add('image-load-error') }">
                  </image>
                  <!-- 图片加载失败或未加载时显示的占位 -->
                  <view v-if="!message.fileUrl || message.failed" class="image-placeholder">
                    <text class="fa-icon">&#xf03e;</text>
                    <text class="placeholder-text">图片{{message.failed ? '加载失败' : '加载中'}}</text>
                  </view>
                </view>
                <view v-if="message.sending" class="upload-progress">
                  <text>上传中...</text>
                </view>
                <view class="message-status" v-if="isCurrentUser(message.senderId)">
                  <text v-if="message.sending" class="status sending">发送中</text>
                  <text v-else-if="message.failed" class="status failed" @tap.stop="resendMessage(message, index)">发送失败，点击重试</text>
                  <text v-else class="time">{{ formatTime(message.sentAt) }}</text>
                </view>
              </view>
              
              <!-- 视频消息 -->
              <view v-else-if="message.contentType === 'video'" class="file-message video-message" @tap="previewFile(message)">
                <view class="file-thumbnail">
                  <text class="file-icon">&#xf03d;</text>
                  <text class="file-name">{{ message.content }}</text>
                </view>
                <view v-if="message.sending" class="upload-progress">
                  <text>上传中...</text>
                </view>
                <view class="message-status" v-if="isCurrentUser(message.senderId)">
                  <text v-if="message.sending" class="status sending">发送中</text>
                  <text v-else-if="message.failed" class="status failed" @tap="resendMessage(message, index)">发送失败，点击重试</text>
                  <text v-else class="time">{{ formatTime(message.sentAt) }}</text>
                </view>
              </view>
              
              <!-- 音频消息 -->
              <view v-else-if="message.contentType === 'audio'" class="file-message audio-message" @tap="previewFile(message)">
                <view class="file-thumbnail">
                  <text class="fa-icon audio-icon">&#xf028;</text>
                  <view class="audio-content">
                    <text class="file-name">{{ message.content }}</text>
                    <view class="audio-wave">
                      <view class="wave-bar" v-for="i in 4" :key="i"></view>
                    </view>
                  </view>
                </view>
                <view v-if="message.sending" class="upload-progress">
                  <text>上传中...</text>
                </view>
                <view class="message-status" v-if="isCurrentUser(message.senderId)">
                  <text v-if="message.sending" class="status sending">发送中</text>
                  <text v-else-if="message.failed" class="status failed" @tap.stop="resendMessage(message, index)">发送失败，点击重试</text>
                  <text v-else class="time">{{ formatTime(message.sentAt) }}</text>
                </view>
              </view>
              
              <!-- 文件消息 -->
              <view v-else-if="message.contentType === 'file'" class="file-message" @tap="previewFile(message)">
                <view class="file-thumbnail">
                  <text class="file-icon">&#xf15b;</text>
                  <text class="file-name">{{ message.content }}</text>
                </view>
                <view v-if="message.sending" class="upload-progress">
                  <text>上传中...</text>
                </view>
                <view class="message-status" v-if="isCurrentUser(message.senderId)">
                  <text v-if="message.sending" class="status sending">发送中</text>
                  <text v-else-if="message.failed" class="status failed" @tap="resendMessage(message, index)">发送失败，点击重试</text>
                  <text v-else class="time">{{ formatTime(message.sentAt) }}</text>
                </view>
              </view>
              
              <!-- 默认消息 -->
              <view v-else class="bubble-container" :class="isCurrentUser(message.senderId) ? 'right' : 'left'">
                <view class="bubble" :class="isCurrentUser(message.senderId) ? 'right' : 'left'">
                  <text class="message-text">{{ message.content }}</text>
                </view>
                <view class="message-status" v-if="isCurrentUser(message.senderId)">
                  <text v-if="message.sending" class="status sending">发送中</text>
                  <text v-else-if="message.failed" class="status failed" @tap="resendMessage(message, index)">发送失败，点击重试</text>
                  <text v-else class="time">{{ formatTime(message.sentAt) }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>
    
    <!-- 输入区域 -->
    <view class="input-area">
 <!--     <button type="button" class="file-btn" @tap.stop="toggleFileOptions">
        <text class="fa-icon">&#xf0c6;</text>
      </button> -->
      <input 
        type="text" 
        class="message-input" 
        v-model="messageContent" 
        placeholder="输入消息..." 
        :disabled="sending"
        confirm-type="send"
        @confirm="handleSend"
        @tap.stop
      />
      <button 
        type="button" 
        class="emoji-btn" 
        @tap.stop="toggleEmojiPicker"
      >
        <text class="fa-icon">&#xf118;</text>
      </button>
      <button 
        type="button" 
        class="send-btn" 
        @tap="handleSend" 
        :disabled="!messageContent.trim() || sending"
      >
        发送
      </button>
    </view>
    
    <!-- 表情包选择器 -->
    <view class="emoji-picker" v-if="showEmojiPicker" @tap.stop>
      <view class="emoji-grid">
        <view 
          class="emoji-item" 
          v-for="(emoji, index) in emojis" 
          :key="index"
          @tap="selectEmoji(emoji)"
        >
          {{ emoji }}
        </view>
      </view>
    </view>

    <!-- 文件选项面板 -->
    <view class="file-options" v-if="showFileOptions" @tap.stop>
      <view class="file-option-title">选择文件类型</view>
      <view class="file-options-grid">
        <view class="file-option-item" @tap="chooseAndUploadImage">
          <text class="file-option-icon fa-icon">&#xf03e;</text>
          <text class="file-option-label">图片</text>
        </view>
        <view class="file-option-item" @tap="chooseAndUploadVideo">
          <text class="file-option-icon fa-icon">&#xf03d;</text>
          <text class="file-option-label">视频</text>
        </view>
        <!-- #ifdef H5 -->
        <view class="file-option-item" @tap="triggerFileUpload">
          <text class="file-option-icon fa-icon">&#xf1c7;</text>
          <text class="file-option-label">文件</text>
        </view>
        <!-- #endif -->
      </view>
    </view>
    
    <!-- 隐藏的文件输入 (仅在H5环境下使用) -->
    <!-- #ifdef H5 -->
    <input 
      type="file"
      class="hidden-file-input"
      ref="fileInputRef"
      @change="handleFileSelect"
    />
    <!-- #endif -->
    
    <!-- 上传进度条 -->
    <view class="upload-progress-bar" v-if="isUploading">
      <view class="progress-inner" :style="{ width: uploadProgress + '%' }"></view>
      <text class="progress-text">上传中 {{ uploadProgress }}%</text>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.chat-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
  position: relative;
  padding-bottom: calc(140rpx + env(safe-area-inset-bottom)); /* 为底部输入框留出空间 */
}

.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  height: 88rpx;
  background-color: #fff;
  display: flex;
  align-items: center;
  padding: 0 30rpx;
  padding-top: var(--status-bar-height, 44px);
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.back-btn, .options-btn {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .fa-icon {
    font-size: 36rpx;
    color: #666;
  }
  
  &:active {
    opacity: 0.7;
  }
}

.title {
  font-weight: 500;
  font-size: 32rpx;
  color: #333;
  flex: 1;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0 20rpx;
}

.messages-container {
  flex: 1;
  padding: 30rpx;
  padding-top: calc(88rpx + var(--status-bar-height, 44px) + 20rpx); /* 为顶部导航栏留出空间 */
  height: calc(100vh - 140rpx - env(safe-area-inset-bottom)); /* 减去输入框的高度 */
  box-sizing: border-box;
  overflow-y: auto;
}

.load-more {
  text-align: center;
  padding: 20rpx 0;
  
  text {
    font-size: 24rpx;
    color: #999;
  }
}

.messages {
  display: flex;
  flex-direction: column;
  gap: 50rpx; /* 增加消息之间间距 */
  padding-bottom: 40rpx; /* 增加底部间距 */
  width: 100%;
}

.message-wrapper {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch; /* 确保子元素填满宽度 */
}

.message {
  display: flex;
  align-items: flex-start;
  max-width: 100%;
  position: relative; /* 添加相对定位 */
  
  &.left {
    align-self: flex-start;
    justify-content: flex-start;
    
    .bubble, .image-message, .file-message {
      margin-right: 80rpx; /* 防止消息气泡太靠右 */
    }
  }
  
  &.right {
    align-self: flex-end;
    justify-content: flex-end;
    flex-direction: row-reverse;
    
    .bubble, .image-message, .file-message {
      margin-left: 80rpx; /* 防止消息气泡太靠左 */
    }
    
    .message-status {
      right: 0; /* 右对齐状态信息 */
    }
  }
  
  .avatar {
    width: 80rpx;
    height: 80rpx;
    border-radius: 50%;
    margin: 0 20rpx;
    flex-shrink: 0;
    background-color: #f0f0f0;
    position: relative;
    z-index: 2;
  }
  
  .content {
    display: flex;
    flex-direction: column;
    max-width: 70%; /* 限制内容宽度 */
    min-width: 60rpx; /* 确保内容区域有最小宽度 */
    flex-shrink: 1; /* 允许收缩 */
    flex-grow: 0; /* 不允许增长 */
    width: auto; /* 自动宽度 */
    
    .sender-name {
      font-size: 24rpx;
      color: #666;
      margin-bottom: 6rpx;
      margin-left: 12rpx;
    }
  }
  
  /* 添加气泡容器，处理对齐和状态信息 */
  .bubble-container {
    display: flex;
    flex-direction: column;
    position: relative;
    width: fit-content; /* 根据内容自适应宽度 */
    max-width: 100%; /* 确保不超过父容器 */
    
    &.left {
      align-self: flex-start; /* 左对齐 */
    }
    
    &.right {
      align-self: flex-end; /* 右对齐 */
    }
  }
  
  .bubble {
    padding: 20rpx 24rpx;
    font-size: 28rpx;
    line-height: 1.5;
    word-wrap: break-word;
    word-break: break-word; /* 允许在任何位置换行 */
    border-radius: 30rpx;
    position: relative;
    display: block; /* 改为块级元素确保文本正确换行 */
    max-width: 100%; /* 确保不超过父容器宽度 */
    box-sizing: border-box; /* 确保padding不会导致宽度溢出 */
    overflow: hidden; /* 防止内容溢出 */
    
    &.left {
      background-color: #ece9fd;
      color: #333;
      border-top-left-radius: 8rpx;
      align-self: flex-start; /* 左侧对齐 */
    }
    
    &.right {
      background-color: #a691ff;
      color: white;
      border-top-right-radius: 8rpx;
      align-self: flex-end; /* 右侧对齐 */
    }
  }
  
  /* 消息文本样式 */
  .message-text {
    white-space: pre-wrap; /* 保留空白并换行 */
    overflow-wrap: break-word; /* 允许长单词换行 */
    word-break: break-word; /* 允许在单词中间换行 */
    width: 100%; /* 填满气泡宽度 */
    display: inline-block; /* 内联块级元素 */
  }
  
  // 文件消息统一样式
  .image-message {
    position: relative;
    max-width: 300rpx;
    border-radius: 16rpx;
    overflow: hidden;
    margin: 10rpx 0;
    
    .image-container {
      position: relative;
      max-width: 100%;
      height: 100%;
      min-height: 150rpx;
      background-color: #f5f5f5;
      border-radius: 16rpx;
    }
    
    .message-image {
      width: 100%;
      max-height: 400rpx;
      object-fit: cover;
      border-radius: 16rpx;
      background-color: #f5f5f5;
      
      &.uploading {
        opacity: 0.7;
      }
      
      &.image-load-error {
        opacity: 0.3;
      }
    }
    
    .image-placeholder {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background-color: #f5f5f5;
      border-radius: 16rpx;
      padding: 20rpx;
      
      .fa-icon {
        font-size: 40rpx;
        color: #999;
        margin-bottom: 10rpx;
      }
      
      .placeholder-text {
        font-size: 24rpx;
        color: #999;
        text-align: center;
      }
    }
  }
  
  .file-message {
    padding: 20rpx 24rpx;
    margin: 10rpx 0;
    background-color: #f5f5f5;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    position: relative;
    max-width: 400rpx;
    
    &.video-message .file-icon {
      color: #ff7979;
    }
    
    &.audio-message {
      .audio-icon {
        font-size: 40rpx;
        margin-right: 20rpx;
        color: #4facfe;
      }
      
      .audio-content {
        display: flex;
        flex-direction: column;
        flex: 1;
        overflow: hidden;
        
        .file-name {
          font-size: 26rpx;
          color: #333;
          margin-bottom: 8rpx;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        
        .audio-wave {
          display: flex;
          align-items: center;
          height: 20rpx;
          gap: 6rpx;
          
          .wave-bar {
            width: 4rpx;
            height: 100%;
            background-color: #4facfe;
            opacity: 0.7;
            border-radius: 2rpx;
            
            &:nth-child(1) {
              height: 60%;
              animation: wave 1.2s ease-in-out infinite;
            }
            
            &:nth-child(2) {
              height: 85%;
              animation: wave 1.1s ease-in-out infinite 0.1s;
            }
            
            &:nth-child(3) {
              height: 40%;
              animation: wave 1.3s ease-in-out infinite 0.2s;
            }
            
            &:nth-child(4) {
              height: 70%;
              animation: wave 1.4s ease-in-out infinite 0.3s;
            }
          }
          
          @keyframes wave {
            0%, 100% {
              transform: scaleY(1);
            }
            50% {
              transform: scaleY(0.6);
            }
          }
        }
      }
    }
    
    .file-thumbnail {
      display: flex;
      align-items: center;
      width: 100%;
      
      .file-icon {
        font-size: 40rpx;
        margin-right: 20rpx;
        color: #666;
      }
      
      .file-name {
        flex: 1;
        font-size: 28rpx;
        color: #333;
        word-break: break-all;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }
  
  .upload-progress {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5);
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    
    text {
      color: #fff;
      font-size: 24rpx;
    }
  }

  .message-status {
    position: absolute;
    bottom: -36rpx;
    font-size: 22rpx;
    white-space: nowrap;
    right: 0; /* 默认右对齐 */
    
    .time {
      color: #999;
    }
    
    .status {
      &.sending {
        color: #999;
      }
      
      &.failed {
        color: #ff6b6b;
      }
    }
  }
}

.input-area {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  padding: 20rpx;
  background-color: white;
  border-top: 1rpx solid #eee;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  transform: translateZ(0); /* 启用硬件加速 */
  will-change: transform; /* 优化性能 */
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
  -webkit-backface-visibility: hidden; /* 优化Safari性能 */
}

.file-btn, .emoji-btn {
  width: 80rpx;
  height: 80rpx;
  min-width: 80rpx; /* 防止挤压 */
  background-color: #f0f0f0;
  color: #666;
  border: none;
  border-radius: 16rpx;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  
  &:active {
    background-color: #e0e0e0;
  }
}

.emoji-btn {
  margin-left: 20rpx;
}

.send-btn {
  width: 120rpx;
  min-width: 120rpx; /* 防止挤压 */
  height: 80rpx;
  background-color: #a691ff;
  color: white;
  border: none;
  border-radius: 16rpx;
  font-size: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  margin-left: 20rpx;
  line-height: 1;
  
  &:active {
    background-color: #8e76e5;
  }
  
  &:disabled {
    background-color: #ccc;
  }
}

.message-input {
  flex: 1;
  height: 80rpx;
  margin: 0 20rpx;
  padding: 0 24rpx;
  font-size: 28rpx;
  background-color: #f9f9ff;
  border: none;
  border-radius: 16rpx;
}

.emoji-picker {
  position: absolute;
  bottom: 120rpx; /* 位于输入框上方 */
  left: 0;
  right: 0;
  background-color: white;
  border-top: 1rpx solid #eee;
  box-shadow: 0 -4rpx 10rpx rgba(0, 0, 0, 0.05);
  padding: 20rpx;
  z-index: 10;
  max-height: 400rpx;
  
  .emoji-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    
    .emoji-item {
      width: 70rpx;
      height: 70rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40rpx;
      margin: 10rpx;
      cursor: pointer;
      
      &:hover {
        background-color: #f5f5f5;
        border-radius: 8rpx;
      }
    }
  }
}

.file-options {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background-color: #fff;
  border-radius: 20rpx 20rpx 0 0;
  box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
  z-index: 100;
  padding: 30rpx 20rpx;
  padding-bottom: calc(30rpx + env(safe-area-inset-bottom));
  transform: translateY(100%);
  animation: slide-up 0.25s forwards;
  
  @keyframes slide-up {
    to {
      transform: translateY(0);
    }
  }
  
  .file-option-title {
    text-align: center;
    margin-bottom: 30rpx;
    font-size: 32rpx;
    font-weight: 500;
    color: #333;
  }
  
  .file-options-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-around;
    
    .file-option-item {
      width: 25%;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 30rpx 0;
      
      &:active {
        background-color: #f5f5f5;
        border-radius: 8rpx;
      }
      
      .file-option-icon {
        font-size: 60rpx;
        margin-bottom: 16rpx;
        color: #a691ff;
      }
      
      .file-option-label {
        font-size: 28rpx;
        color: #333;
      }
    }
  }
}

.hidden-file-input {
  display: none;
}

.upload-progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 6rpx;
  background-color: #f0f0f0;
  z-index: 1000;
  
  .progress-inner {
    height: 100%;
    background-color: #a691ff;
    transition: width 0.3s ease;
  }
  
  .progress-text {
    position: absolute;
    top: 12rpx;
    right: 20rpx;
    font-size: 24rpx;
    color: #a691ff;
    background-color: rgba(255, 255, 255, 0.9);
    padding: 4rpx 12rpx;
    border-radius: 20rpx;
  }
}

// 重新调整工具栏样式
.tools-container {
  display: flex;
  
  .tool-button {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    
    .fa-icon {
      font-size: 20px;
      color: #999;
    }
    
    &:active {
      background-color: #f0f0f0;
      border-radius: 20px;
    }
  }
}
</style> 