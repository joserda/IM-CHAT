<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick, provide } from 'vue'
import { useUserStore } from '@/pinia/user'
import { ensureAuthenticated, getTokenFromStorage } from '@/utils/auth'
import { getFullImageUrl } from '@/config/file-config'
import { baseUrl } from '@/utils/request'
import { markConversationAsRead, deleteConversation } from '@/api/conversation'
import ActionMenu from '@/components/ActionMenu.vue'
import websocketClient from '@/utils/websocket'
import CustomTabBar from '@/components/CustomTabBar.vue'
import { useMessageStore } from '@/pinia/message'
import messageNotification from '@/utils/message-notification'

// 状态管理
const userStore = useUserStore()
const messageStore = useMessageStore()
const isLoading = ref(true)
const isLoggedIn = ref(true)
const searchKeyword = ref('')
const showActionMenu = ref(false)
const lastRefreshTime = ref(Date.now())
const refreshingDown = ref(false) // 下拉刷新状态
const loadingMore = ref(false) // 加载更多状态
const skeletonRows = ref(Array(5).fill(0)) // 骨架屏数据
const showSkeletonLoader = ref(true) // 显示骨架屏

// 滑动操作相关
const currentSlideIndex = ref(-1)
const swipeWidth = ref(180) // 滑动显示的操作宽度
const touchStartX = ref(0) // 触摸开始的X坐标
const touchEndX = ref(0) // 触摸结束的X坐标

// 添加菜单项
const actionMenuItems = [
  { id: 'add_friend', text: '添加好友', icon: '👤' },
  { id: 'create_group', text: '创建群聊', icon: '👥' },
  { id: 'join_group', text: '加入群聊', icon: '🔑' }
];

// 将格式化后的会话列表作为计算属性
const conversationList = computed(() => {
  // 获取消息存储中的格式化后会话列表
  const allConversations = messageStore.formattedConversations;
  
  // 如果有搜索关键词，进行过滤
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase();
    return allConversations.filter(conversation => {
      // 匹配会话名称
      const nameMatch = conversation.name && 
                       conversation.name.toLowerCase().includes(keyword);
      
      // 匹配最近消息内容
      const contentMatch = conversation.lastMessage && 
                          conversation.lastMessage.content &&
                          conversation.lastMessage.content.toLowerCase().includes(keyword);
      
      return nameMatch || contentMatch;
    });
  }
  
  return allConversations;
});

// 计算未读消息总数
const totalUnreadCount = computed(() => {
  return messageStore.totalUnreadCount;
});

// 检查登录状态
const checkLoginStatus = () => {
  const hasToken = !!getTokenFromStorage();
  isLoggedIn.value = hasToken;
  return hasToken;
}

// 获取会话列表 - 添加节流机制
const fetchConversations = async (showLoading = true, forceRefresh = false) => {
  if (showLoading) {
    isLoading.value = true;
  }
  
  if (!checkLoginStatus()) {
    console.log('用户未登录，无法获取会话列表');
    isLoading.value = false;
    if (refreshingDown.value) {
      uni.stopPullDownRefresh();
      refreshingDown.value = false;
    }
    return;
  }
  
  try {
    await messageStore.fetchConversationsAndUpdateUnread(forceRefresh);
    console.log('获取会话列表成功:', messageStore.conversations.length + '条会话');
    
    // 显示通知给用户
    if (forceRefresh) {
      uni.showToast({
        title: '已更新最新会话',
        icon: 'success',
        duration: 1500
      });
    }
  } catch (error) {
    console.error('获取会话列表失败:', error);
    
    // 如果不是401错误，显示提示
    if (error.code !== 401) {
      uni.showToast({
        title: '获取会话列表失败，请下拉刷新重试',
        icon: 'none'
      });
    }
  } finally {
    isLoading.value = false;
    if (refreshingDown.value) {
      uni.stopPullDownRefresh();
      refreshingDown.value = false;
    }
    showSkeletonLoader.value = false;
  }
}

// 处理WebSocket消息的方法
const handleWebSocketMessage = (message) => {
  console.log('收到WebSocket消息:', message);
  
  // 将消息处理交给消息存储处理
  messageStore.handleNewMessage(message);
}

// 设置WebSocket连接
const setupWebSocket = () => {
  if (checkLoginStatus()) {
    // 连接WebSocket
    websocketClient.connect();
    
    // 添加消息监听
    websocketClient.addMessageListener(handleWebSocketMessage);
  }
}

// 清理WebSocket连接
const cleanupWebSocket = () => {
  if (checkLoginStatus()) {
    websocketClient.removeMessageListener(handleWebSocketMessage);
  }
}

// 标记会话为已读
const markAsRead = async (conversation) => {
  try {
    // 使用消息存储标记已读
    await messageStore.markConversationAsRead(conversation.type, conversation.targetId);
  } catch (error) {
    console.error('标记会话已读失败:', error);
  }
}

// 删除会话
const handleDeleteConversation = async (conversation, e) => {
  // 阻止冒泡，防止触发进入聊天室
  e && e.stopPropagation();
  
  try {
    // 显示确认弹窗
    uni.showModal({
      title: '删除会话',
      content: '确定要删除此会话吗？',
      success: async (res) => {
        if (res.confirm) {
          // 显示加载状态
          uni.showLoading({
            title: '删除中...'
          });
          
          await deleteConversation(conversation.type, conversation.targetId);
          
          // 从消息存储中移除会话
          const updatedConversations = messageStore.conversations.filter(
            item => !(item.type === conversation.type && item.targetId === conversation.targetId)
          );
          
          // 更新消息存储中的会话列表
          messageStore.updateFromConversations(updatedConversations);
          
          uni.hideLoading();
          uni.showToast({
            title: '已删除会话',
            icon: 'success'
          });
        }
      }
    });
  } catch (error) {
    uni.hideLoading();
    console.error('删除会话失败:', error);
    uni.showToast({
      title: '删除会话失败',
      icon: 'none'
    });
  }
}

// 置顶会话
const handlePinConversation = (conversation, e) => {
  // 阻止冒泡
  e && e.stopPropagation();
  
  // TODO: 实现会话置顶功能
  uni.showToast({
    title: '置顶功能即将上线',
    icon: 'none'
  });
}

// 静音会话
const handleMuteConversation = (conversation, e) => {
  // 阻止冒泡
  e && e.stopPropagation();
  
  // TODO: 实现会话静音功能
  uni.showToast({
    title: '静音功能即将上线',
    icon: 'none'
  });
}

// 进入聊天界面
const enterChatroom = async (conversation) => {
  // 关闭滑动状态
  currentSlideIndex.value = -1;
  
  // 标记为已读
  if (conversation.unreadCount > 0) {
    await markAsRead(conversation);
  }
  
  // 跳转到聊天室
  uni.navigateTo({
    url: `/pages/chatroom/chatroom?targetId=${conversation.targetId}&targetName=${conversation.name}&avatar=${encodeURIComponent(conversation.avatar)}&type=${conversation.type}`
  });
}

// 打开菜单
const openActionMenu = () => {
  showActionMenu.value = true;
}

// 处理菜单操作
const handleMenuAction = (item) => {
  console.log('选择了菜单项:', item);
  
  switch (item.id) {
    case 'add_friend':
      uni.navigateTo({
        url: '/pages/add-contact/add-contact'
      });
      break;
    case 'create_group':
      uni.navigateTo({
        url: '/pages/group/create-group'
      });
      break;
    case 'join_group':
      uni.navigateTo({
        url: '/pages/group/join-group'
      });
      break;
    default:
      console.log('未知的菜单选项:', item.id);
  }
}

// 清空搜索
const clearSearch = () => {
  searchKeyword.value = '';
}

// 处理下拉刷新
const handlePullDownRefresh = () => {
  refreshingDown.value = true;
  fetchConversations(false, true);
}

// 处理上拉加载更多
const handleReachBottom = () => {
  // 消息列表暂不支持加载更多
}

// 滑动操作开始
const handleTouchStart = (index, event) => {
  // 记录触摸开始的X坐标
  touchStartX.value = event.touches[0].clientX;
  
  // 如果已经有打开的项且不是当前项，先关闭它
  if (currentSlideIndex.value !== -1 && currentSlideIndex.value !== index) {
    currentSlideIndex.value = -1;
  }
}

// 滑动操作移动
const handleTouchMove = (index, event) => {
  // 记录触摸移动的X坐标
  touchEndX.value = event.touches[0].clientX;
}

// 滑动操作结束
const handleTouchEnd = (index, event) => {
  // 计算滑动距离
  const swipeDistance = touchStartX.value - touchEndX.value;
  
  // 如果向左滑动且距离超过50，则显示操作按钮
  if (swipeDistance > 50) {
    currentSlideIndex.value = index;
  } 
  // 如果向右滑动且距离超过50，则关闭操作按钮
  else if (swipeDistance < -50) {
    currentSlideIndex.value = -1;
  }
  
  // 重置触摸坐标
  touchStartX.value = 0;
  touchEndX.value = 0;
}

// 关闭所有滑动菜单
const closeAllSlideMenu = () => {
  currentSlideIndex.value = -1;
}

// 添加获取头像URL的函数
const getAvatarUrl = (avatar) => {
  return avatar ? getFullImageUrl(avatar, baseUrl) : '/static/default-avatar.png';
}

// 添加格式化最后消息的函数
const formatLastMessage = (message) => {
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

// 添加格式化时间的函数
const formatTime = (timeString) => {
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

// 生命周期
onMounted(() => {
  // 设置页面标题
  uni.setNavigationBarTitle({
    title: '消息'
  });
  
  // 优化加载体验，使用骨架屏
  // 先显示骨架屏
  showSkeletonLoader.value = true;
  
  // 延迟加载会话列表，给骨架屏一点显示时间
  setTimeout(() => {
    // 尝试加载缓存数据
    const cachedData = uni.getStorageSync('conversationsCache');
    if (cachedData && cachedData.data && cachedData.data.length > 0) {
      messageStore.updateFromConversations(cachedData.data);
      isLoading.value = false;
    }
    
    // 获取实时数据
    fetchConversations();
  }, 300);
  
  // 设置WebSocket
  setupWebSocket();
  
  // 启动消息通知服务
  messageNotification.startPolling(30000);
});

onUnmounted(() => {
  // 清理WebSocket
  cleanupWebSocket();
});

// 页面生命周期钩子
defineExpose({
  onPullDownRefresh: handlePullDownRefresh,
  onReachBottom: handleReachBottom,
  onShow() {
    // 重新登录检查
    const loggedIn = checkLoginStatus();
    
    // 每次显示页面时，尝试更新会话列表
    if (loggedIn) {
      // 判断距离上次刷新的时间，避免频繁刷新
      const now = Date.now();
      if (now - lastRefreshTime.value > 10000) { // 10秒间隔
        fetchConversations(false);
        lastRefreshTime.value = now;
      }
    }
    
    // 确保WebSocket连接
    if (loggedIn && !websocketClient.isConnected) {
      setupWebSocket();
    }
  }
});
</script>

<template>
  <view class="message-list-container tabbar-page-fix">
    <!-- 自定义导航栏 -->
    <view class="header">
      <view class="user-info" @tap="() => uni.navigateTo({url: '/pages/settings/settings'})">
        <image 
          class="user-avatar" 
          :src="getAvatarUrl(userStore.userInfo?.avatarUrl)" 
          mode="aspectFill"
        />
        <view class="user-details">
          <text class="user-name">{{ userStore.userInfo?.nickname || userStore.userInfo?.username || '未登录' }}</text>
          <text class="user-bio">{{ userStore.userInfo?.bio || '点击编辑个人资料' }}</text>
        </view>
      </view>
      <view class="title">消息</view>
      <view class="header-right">
        <view class="add-icon" @tap="openActionMenu">
          <text class="fa-icon">➕</text>
        </view>
      </view>
    </view>
    
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-container">
        <text class="fa-icon search-icon">🔍</text>
        <input 
          class="search-input" 
          type="text" 
          placeholder="搜索会话" 
          v-model="searchKeyword"
        />
        <text class="clear-btn" v-if="searchKeyword" @tap="clearSearch">❌</text>
      </view>
    </view>
    
    <!-- 未读消息总数提示 -->
    <view class="total-unread" v-if="totalUnreadCount > 0">
      <text>您有 {{ totalUnreadCount }} 条未读消息</text>
    </view>
    
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading && conversationList.length === 0">
      <view class="loading-spinner"></view>
      <text class="loading-text">加载中...</text>
    </view>
    
    <!-- 未登录状态 -->
    <view class="not-logged-in" v-else-if="!isLoggedIn">
      <text class="login-prompt">您尚未登录</text>
      <button class="login-btn" @tap="() => uni.navigateTo({url: '/pages/login/login'})">
        立即登录
      </button>
    </view>
    
    <!-- 已登录但会话为空 -->
    <view class="empty-container" v-else-if="conversationList.length === 0">
      <text class="empty-text">{{ searchKeyword ? '未找到匹配的会话' : '暂无会话' }}</text>
      <button class="add-btn" @tap="() => uni.navigateTo({url: '/pages/contacts/contacts'})" v-if="!searchKeyword">
        查看联系人
      </button>
    </view>
    
    <!-- 会话列表 -->
    <view class="conversation-list" v-else @tap="closeAllSlideMenu">
      <view 
        class="conversation-item-wrapper" 
        v-for="(conversation, index) in conversationList" 
        :key="index"
        @touchstart="(e) => handleTouchStart(index, e)"
        @touchmove="(e) => handleTouchMove(index, e)"
        @touchend="(e) => handleTouchEnd(index, e)"
      >
        <view 
          class="conversation-item" 
          :class="{'slide-open': currentSlideIndex === index}"
          @tap.stop="enterChatroom(conversation)"
        >
          <view class="left">
            <view class="avatar-container">
              <image 
                class="avatar" 
                :src="getAvatarUrl(conversation.avatar)" 
                mode="aspectFill"
              />
              <view class="badge" v-if="conversation.unreadCount > 0">
                {{ conversation.unreadCount > 99 ? '99+' : conversation.unreadCount }}
              </view>
            </view>
            <view class="info">
              <view class="name-time">
                <text class="name">{{ conversation.name }}</text>
                <text class="time">{{ formatTime(conversation.lastMessage?.createdAt) }}</text>
              </view>
              <text class="message">{{ formatLastMessage(conversation.lastMessage) }}</text>
            </view>
          </view>
        </view>
        
        <!-- 滑动显示的删除按钮 -->
        <view class="slide-actions" :class="{'slide-actions-show': currentSlideIndex === index}">
          <button class="delete-action" @tap.stop="handleDeleteConversation(conversation, $event)">
            <!-- <text class="fa-icon">&#xf1f8;</text> -->
            <text>删除</text>
          </button>
        </view>
      </view>
    </view>
    
    <!-- 引入ActionMenu组件 -->
    <action-menu
      :visible="showActionMenu"
      :items="actionMenuItems"
      @select="handleMenuAction"
      @close="showActionMenu = false"
    ></action-menu>
    
    <!-- 自定义底部标签栏 -->
    <custom-tab-bar :currentIndex="0" class="tab-bar-fixed" />
  </view>
</template>

<style lang="scss" scoped>
.message-list-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding-bottom: calc(110rpx + env(safe-area-inset-bottom)); /* 为底部TabBar留出空间 */
  position: relative;
  box-sizing: border-box;
  /* 添加性能优化 */
  will-change: transform;
  transform: translateZ(0);
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  padding-top: calc(var(--status-bar-height) + 20rpx);
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  /* 添加性能优化 */
  will-change: transform;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  z-index: 10;
  
  .user-info {
    display: flex;
    align-items: center;
    max-width: 45%;
    
    .user-avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      background-color: #f0f0f0;
      flex-shrink: 0;
    }
    
    .user-details {
      margin-left: 20rpx;
      display: flex;
      flex-direction: column;
      
      .user-name {
        font-size: 30rpx;
        color: #333;
        margin-bottom: 6rpx;
        max-width: 160rpx;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
        font-weight: 500;
      }
    
      .user-bio {
        font-size: 22rpx;
        color: #989494;
        max-width: 160rpx;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
      }
    }
  }
  
  .title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    text-align: center;
  }
  
  .header-right {
    display: flex;
    align-items: center;
    margin-left: auto;
    
    .add-icon {
      padding: 12rpx;
      border-radius: 50%;
      transition: background-color 0.2s ease;
      
      &:active {
        background-color: rgba(0, 0, 0, 0.05);
      }
      
      .fa-icon {
        font-size: 46rpx;
        color: #a691ff;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }
  }
}

.search-bar {
  padding: 16rpx 30rpx;
  background-color: white;
  /* 添加性能优化 */
  will-change: transform;
  transform: translateZ(0);
  
  .search-input-container {
    position: relative;
    display: flex;
    align-items: center;
    
    .search-icon {
      position: absolute;
      left: 20rpx;
      color: #999;
      font-size: 28rpx;
    }
    
    .search-input {
      flex: 1;
      height: 70rpx;
      background-color: #f5f5f5;
      border-radius: 20rpx;
      padding: 0 70rpx 0 60rpx;
      font-size: 28rpx;
    }
    
    .clear-btn {
      position: absolute;
      right: 20rpx;
      color: #999;
      font-size: 28rpx;
      font-family: 'Font Awesome 5 Free';
      z-index: 2;
    }
  }
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
  
  .loading-spinner {
    width: 60rpx;
    height: 60rpx;
    border: 4rpx solid rgba(166, 145, 255, 0.3);
    border-radius: 50%;
    border-top-color: #a691ff;
    animation: spin 0.8s linear infinite;
    margin-bottom: 20rpx;
  }
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  
  .loading-text {
    font-size: 28rpx;
    color: #999;
  }
}

.not-logged-in,
.empty-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  
  .login-prompt,
  .empty-text {
    font-size: 32rpx;
    color: #999;
    margin-bottom: 40rpx;
  }
  
  .login-btn,
  .add-btn {
    width: 60%;
    height: 80rpx;
    line-height: 80rpx;
    background-color: #a691ff;
    color: #fff;
    font-size: 28rpx;
    border-radius: 8rpx;
    text-align: center;
  }
}

.conversation-list {
  padding: 0;
  
  .conversation-item-wrapper {
    position: relative;
    width: 100%;
    overflow: hidden;
    
    .conversation-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 15rpx 10rpx;
      border-bottom: 2rpx solid #f0f0f0;
      transition: transform 0.3s ease;
      background-color: #fff;
      width: 100%;
      
      &:active {
        background-color: rgba(0, 0, 0, 0.03);
      }
      
      &.slide-open {
        transform: translateX(-180rpx);
      }
      
      .left {
        display: flex;
        flex: 1;
        width: 100%;
        
        .avatar-container {
          position: relative;
          margin-right: 20rpx;
          
          .avatar {
            width: 90rpx;
            height: 90rpx;
            border-radius: 45rpx;
            background-color: #f0f0f0;
          }
          
          .badge {
            position: absolute;
            top: -6rpx;
            right: -6rpx;
            min-width: 36rpx;
            height: 36rpx;
            background-color: #ff6b6b;
            color: white;
            border-radius: 18rpx;
            font-size: 22rpx;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0 6rpx;
          }
        }
        
        .info {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          overflow: hidden;
          
          .name-time {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8rpx;
            
            .name {
              font-size: 30rpx;
              color: #333;
              font-weight: 500;
            }
            
            .time {
              font-size: 24rpx;
              color: #999;
              flex-shrink: 0;
              margin-left: 10rpx;
            }
          }
          
          .message {
            font-size: 26rpx;
            color: #999;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
          }
        }
      }
    }
    
    .slide-actions {
      position: absolute;
      top: 0;
      right: 0;
      height: 100%;
      display: flex;
      transform: translateX(100%);
      transition: transform 0.3s ease;
      
      &.slide-actions-show {
        transform: translateX(0);
      }
      
      .delete-action {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        width: 180rpx;
        height: 100%;
        background-color: #ff6b6b;
        color: white;
        border: none;
        
        &::after {
          border: none;
        }
        
        .fa-icon {
          font-size: 40rpx;
          margin-bottom: 10rpx;
        }
        
        text {
          font-size: 24rpx;
        }
      }
    }
  }
}

.total-unread {
  padding: 16rpx 30rpx;
  background-color: #f0f8ff;
  border-left: 8rpx solid #a691ff;
  margin-bottom: 10rpx;
  
  text {
    font-size: 28rpx;
    color: #333;
  }
}
</style> 