<script setup>
import { ref, onMounted, computed, onUnmounted } from 'vue'
import { useUserStore } from '@/pinia/user'
import { ensureAuthenticated, getTokenFromStorage } from '@/utils/auth'
import { getFriendList, getFriendRequests, handleFriendRequest, deleteFriend, acceptFriendRequest, rejectFriendRequest } from '@/api/friendship'
import { getUserGroups } from '@/api/group'
import { getFullImageUrl } from '@/config/file-config'
import { baseUrl } from '@/utils/request'
import CustomTabBar from '@/components/CustomTabBar.vue'
import ActionMenu from '@/components/ActionMenu.vue'

const userStore = useUserStore()
const isLoading = ref(true)
const isLoggedIn = ref(true)
const friendList = ref([])
const friendRequests = ref([])
const groupList = ref([])
const activeTab = ref('friends') // friends, requests, or groups
const searchKeyword = ref('')
const showActionMenu = ref(false) // 添加动作菜单显示状态

// 检查登录状态
const checkLoginStatus = () => {
  const hasToken = !!getTokenFromStorage()
  isLoggedIn.value = hasToken
  return hasToken
}

// 获取好友列表
const getFriends = async () => {
  try {
    isLoading.value = true
    
    // 检查是否登录
    if (!checkLoginStatus()) {
      console.log('用户未登录，无法获取好友列表')
      isLoading.value = false
      return
    }
    
    const result = await getFriendList()
    friendList.value = result || []
    console.log('获取好友列表成功', friendList.value)
  } catch (error) {
    console.error('获取好友列表失败:', error)
    
    // 如果不是401错误，显示提示
    if (error.code !== 401) {
      uni.showToast({
        title: '获取好友列表失败，请下拉刷新重试',
        icon: 'none'
      })
    }
  } finally {
    isLoading.value = false
    uni.stopPullDownRefresh()
  }
}

// 获取好友请求列表
const getRequests = async () => {
  try {
    isLoading.value = true
    
    // 检查是否登录
    if (!checkLoginStatus()) {
      console.log('用户未登录，无法获取好友请求')
      isLoading.value = false
      return
    }
    
    const result = await getFriendRequests()
    friendRequests.value = result || []
    console.log('获取好友请求成功', friendRequests.value)
  } catch (error) {
    console.error('获取好友请求失败:', error)
    
    // 如果不是401错误，显示提示
    if (error.code !== 401) {
      uni.showToast({
        title: '获取好友请求失败，请下拉刷新重试',
        icon: 'none'
      })
    }
  } finally {
    isLoading.value = false
    uni.stopPullDownRefresh()
  }
}

// 获取群聊列表
const getGroups = async () => {
  try {
    isLoading.value = true
    
    // 检查是否登录
    if (!checkLoginStatus()) {
      console.log('用户未登录，无法获取群聊列表')
      isLoading.value = false
      return
    }
    
    const result = await getUserGroups()
    groupList.value = result || []
    console.log('获取群聊列表成功', groupList.value)
  } catch (error) {
    console.error('获取群聊列表失败:', error)
    
    // 如果不是401错误，显示提示
    if (error.code !== 401) {
      uni.showToast({
        title: '获取群聊列表失败，请下拉刷新重试',
        icon: 'none'
      })
    }
  } finally {
    isLoading.value = false
    uni.stopPullDownRefresh()
  }
}

// 加载当前标签页的数据
const loadData = () => {
  if (activeTab.value === 'requests') {
    getRequests()
  } else if (activeTab.value === 'groups') {
    getGroups()
  } else {
    getFriends()
  }
}

// 处理好友请求
const handleRequest = async (requestId, action) => {
  try {
    // 使用原始ID，API函数内部已经处理精度问题
    await handleFriendRequest(requestId, action)
    
    // 显示处理结果
    uni.showToast({
      title: action === 'accept' ? '已接受好友请求' : '已拒绝好友请求',
      icon: 'success'
    })
    
    // 更新好友请求列表
    await getRequests()
    
    // 如果接受了请求，也更新好友列表
    if (action === 'accept') {
      await getFriends()
    }
  } catch (error) {
    console.error('处理好友请求失败:', error)
    uni.showToast({
      title: '操作失败，请稍后重试',
      icon: 'none'
    })
  }
}

// 跳转到好友详情
const navigateToFriendDetail = (friend) => {
  // 使用JSON.stringify保留ID精度，然后移除引号得到精确的数字字符串
  const preciseId = JSON.stringify(friend.id).replace(/^"|"$/g, '')
  uni.navigateTo({
    url: `/pages/friend-setting/friend-setting?id=${preciseId}`
  })
}

// 跳转到与好友的聊天
const startChatWithFriend = (friend) => {
  // 使用JSON.stringify保留ID精度，然后移除引号得到精确的数字字符串
  const preciseId = JSON.stringify(friend.id).replace(/^"|"$/g, '')
  uni.navigateTo({
    url: `/pages/chatroom/chatroom?targetId=${preciseId}&targetName=${friend.nickname || friend.username}&avatar=${encodeURIComponent(friend.avatarUrl || '/static/default-avatar.png')}&type=private`
  })
}

// 跳转到群聊详情
const navigateToGroupDetail = (group) => {
  // 使用JSON.stringify保留ID精度，然后移除引号得到精确的数字字符串
  const preciseId = JSON.stringify(group.id).replace(/^"|"$/g, '')
  uni.navigateTo({
    url: `/pages/group-setting/group-setting?id=${preciseId}`
  })
}

// 跳转到群聊
const startGroupChat = (group) => {
  // 使用JSON.stringify保留ID精度，然后移除引号得到精确的数字字符串
  const preciseId = JSON.stringify(group.id).replace(/^"|"$/g, '')
  uni.navigateTo({
    url: `/pages/chatroom/chatroom?targetId=${preciseId}&targetName=${group.name}&avatar=${encodeURIComponent(group.avatarUrl || '/static/default-group.png')}&type=group`
  })
}

// 跳转到添加好友/群聊页面
const navigateToAddContact = () => {
  uni.navigateTo({
    url: '/pages/add-contact/add-contact'
  })
}

// 跳转到创建群聊页面
const navigateToCreateGroup = () => {
  uni.navigateTo({
    url: '/pages/group/create-group'
  })
}

// 切换标签页
const switchTab = (tab) => {
  activeTab.value = tab
  
  // 根据当前标签加载数据
  loadData()
}

// 搜索好友
const filteredFriendList = computed(() => {
  if (!searchKeyword.value) return friendList.value
  
  return friendList.value.filter(friend => {
    const name = (friend.nickname || friend.username || '').toLowerCase()
    return name.includes(searchKeyword.value.toLowerCase())
  })
})

// 搜索群聊
const filteredGroupList = computed(() => {
  if (!searchKeyword.value) return groupList.value
  
  return groupList.value.filter(group => {
    const name = (group.name || '').toLowerCase()
    return name.includes(searchKeyword.value.toLowerCase())
  })
})

// 清除搜索关键词
const clearSearch = () => {
  searchKeyword.value = ''
}

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return ''
  
  const now = new Date()
  const date = new Date(timeString)
  
  // 判断是否是今天
  const isToday = now.toDateString() === date.toDateString()
  
  // 判断是否是昨天
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday = yesterday.toDateString() === date.toDateString()
  
  if (isToday) {
    // 今天，显示时间
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  } else if (isYesterday) {
    // 昨天
    return '昨天'
  } else {
    // 其他日期
    return `${date.getMonth() + 1}/${date.getDate()}`
  }
}

// 获取头像完整URL
const getAvatarUrl = (url) => {
  if (!url) return '/static/default-avatar.png'
  return getFullImageUrl(url, baseUrl)
}

// 添加菜单项
const actionMenuItems = [
  { id: 'add_friend', text: '添加好友', icon: '👤' },
  { id: 'create_group', text: '创建群聊', icon: '👥' },
  { id: 'join_group', text: '加入群聊', icon: '🔑' }
];

// 处理菜单选择
const handleMenuSelect = (item) => {
  // 根据选择的菜单项执行不同操作
  switch (item.id) {
    case 'add_friend':
      uni.navigateTo({ url: '/pages/add-contact/add-contact' });
      break;
    case 'create_group':
      uni.navigateTo({ url: '/pages/group/create-group' });
      break;
    case 'join_group':
      uni.navigateTo({ url: '/pages/group/join-group' });
      break;
  }
}

// 关闭菜单
const closeActionMenu = () => {
  showActionMenu.value = false;
}

// 页面加载时加载数据
onMounted(() => {
  // 加载数据
  loadData()
})

// 页面卸载时清理
onUnmounted(() => {
  // 清理资源
})

// 定义页面生命周期钩子
defineExpose({
  onPullDownRefresh() {
    // 下拉刷新时重新加载数据
    loadData()
  }
})
</script>

<template>
  <view class="contacts-container tabbar-page-fix">
    <!-- 标题栏 -->
    <view class="header">
      <view class="title">联系人</view>
      <view class="header-right">
        <text class="fa-icon" @tap="showActionMenu = true">➕</text>
      </view>
    </view>
    
    <!-- 标签页切换 -->
    <view class="tabs">
      <view 
        class="tab-item" 
        :class="{ active: activeTab === 'friends' }"
        @tap="switchTab('friends')"
      >
        好友
      </view>
      <view 
        class="tab-item" 
        :class="{ active: activeTab === 'groups' }"
        @tap="switchTab('groups')"
      >
        群聊
      </view>
      <view 
        class="tab-item" 
        :class="{ active: activeTab === 'requests' }"
        @tap="switchTab('requests')"
      >
        请求
        <text class="badge" v-if="friendRequests.length > 0">{{ friendRequests.length }}</text>
      </view>
    </view>
    
    <!-- 搜索栏 -->
    <view class="search-bar" v-if="activeTab === 'friends' || activeTab === 'groups'">
      <view class="search-input-container">
        <text class="fa-icon search-icon">🔍</text>
        <input 
          class="search-input" 
          type="text" 
          placeholder="搜索联系人" 
          v-model="searchKeyword"
        />
        <text class="clear-btn" v-if="searchKeyword" @tap="clearSearch">❌</text>
      </view>
    </view>
    
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading">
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
    
    <!-- 好友列表 -->
    <block v-else-if="activeTab === 'friends'">
      <!-- 已登录但好友为空 -->
      <view class="empty-container" v-if="filteredFriendList.length === 0">
        <text class="empty-text">{{ searchKeyword ? '未找到匹配的好友' : '暂无好友' }}</text>
        <button class="add-btn" @tap="navigateToAddContact" v-if="!searchKeyword">
          添加好友
        </button>
      </view>
      
      <!-- 好友列表展示 -->
      <view class="contact-list" v-else>
        <view 
          class="contact-item" 
          v-for="friend in filteredFriendList" 
          :key="friend.id"
        >
          <view class="left" @tap="startChatWithFriend(friend)">
            <image 
              class="avatar" 
              :src="getAvatarUrl(friend.avatarUrl)" 
              mode="aspectFill"
            />
            <view class="info">
              <text class="name">{{ friend.nickname || friend.username }}</text>
              <text class="description" v-if="friend.bio">{{ friend.bio }}</text>
            </view>
          </view>
          <view class="actions">
            <button class="more-btn" @tap="navigateToFriendDetail(friend)">
              <text class="fa-icon">⋯</text>
            </button>
          </view>
        </view>
      </view>
    </block>
    
    <!-- 群聊列表 -->
    <block v-else-if="activeTab === 'groups'">
      <!-- 已登录但群聊为空 -->
      <view class="empty-container" v-if="filteredGroupList.length === 0">
        <text class="empty-text">{{ searchKeyword ? '未找到匹配的群聊' : '暂无群聊' }}</text>
        <button class="add-btn" @tap="navigateToCreateGroup" v-if="!searchKeyword">
          创建群聊
        </button>
      </view>
      
      <!-- 群聊列表展示 -->
      <view class="contact-list" v-else>
        <view 
          class="contact-item" 
          v-for="group in filteredGroupList" 
          :key="group.id"
        >
          <view class="left" @tap="startGroupChat(group)">
            <image 
              class="avatar" 
              :src="getAvatarUrl(group.avatarUrl)" 
              mode="aspectFill"
            />
            <view class="info">
              <text class="name">{{ group.name }}</text>
              <text class="description" v-if="group.description">{{ group.description }}</text>
              <text class="members" v-if="group.memberCount">{{ group.memberCount }}人</text>
            </view>
          </view>
          <view class="actions">
            <button class="more-btn" @tap="navigateToGroupDetail(group)">
              <text class="fa-icon">⋯</text>
            </button>
          </view>
        </view>
      </view>
    </block>
    
    <!-- 好友请求列表 -->
    <block v-else>
      <!-- 已登录但好友请求为空 -->
      <view class="empty-container" v-if="friendRequests.length === 0">
        <text class="empty-text">暂无好友请求</text>
      </view>
      
      <!-- 好友请求列表展示 -->
      <view class="request-list" v-else>
        <view class="request-item" v-for="request in friendRequests" :key="request.id">
          <view class="request-info">
            <image 
              class="avatar" 
              :src="getAvatarUrl(request.senderAvatarUrl)" 
              mode="aspectFill"
            />
            <view class="details">
              <view class="user-info">
                <text class="name">{{ request.senderNickname || request.senderUsername }}</text>
                <text class="time">{{ formatTime(request.createdAt) }}</text>
              </view>
              <text class="message" v-if="request.message">{{ request.message }}</text>
            </view>
          </view>
          <view class="request-actions">
            <button class="accept-btn" @tap="handleRequest(request.id, 'accept')">接受</button>
            <button class="reject-btn" @tap="handleRequest(request.id, 'reject')">拒绝</button>
          </view>
        </view>
      </view>
    </block>
    
    <!-- 添加动作菜单 -->
    <action-menu
      :visible="showActionMenu"
      :items="actionMenuItems"
      @select="handleMenuSelect"
      @close="closeActionMenu"
    ></action-menu>
    
    <!-- 自定义底部标签栏 -->
    <custom-tab-bar :currentIndex="1" class="tab-bar-fixed" />
  </view>
</template>

<style lang="scss" scoped>
.contacts-container {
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
  padding-top: calc(var(--status-bar-height) + 20rpx); /* 增加顶部安全区域 */
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  /* 添加性能优化 */
  will-change: transform;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  z-index: 10;
  
  .title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
  }
  
  .header-right {
    display: flex;
    align-items: center;
    justify-content: center;
    
    .fa-icon {
      font-size: 46rpx;
      color: #a691ff;
      padding: 8rpx;
      border-radius: 50%;
      transition: background-color 0.2s ease;
      
      &:active {
        background-color: rgba(0, 0, 0, 0.05);
      }
    }
  }
}

.tabs {
  display: flex;
  background-color: white;
  border-bottom: 2rpx solid #f0f0f0;
  margin-bottom: 20rpx;
  /* 添加性能优化 */
  will-change: transform;
  transform: translateZ(0);
  
  .tab-item {
    flex: 1;
    padding: 20rpx 0;
    text-align: center;
    font-size: 30rpx;
    color: #666;
    position: relative;
    transition: color 0.2s ease;
    
    &:active {
      background-color: rgba(0, 0, 0, 0.03);
    }
    
    &.active {
      color: #a691ff;
      font-weight: 500;
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 25%;
        width: 50%;
        height: 4rpx;
        background-color: #a691ff;
        border-radius: 2rpx;
      }
    }
    
    .badge {
      position: absolute;
      top: 10rpx;
      right: 25%;
      background-color: #ff6b6b;
      color: white;
      font-size: 20rpx;
      min-width: 30rpx;
      height: 30rpx;
      border-radius: 15rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      transform: translateX(100%);
      padding: 0 6rpx;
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
      border-radius: 35rpx;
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

.not-logged-in {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  
  .login-prompt {
    font-size: 32rpx;
    color: #666;
    margin-bottom: 40rpx;
  }
  
  .login-btn {
    width: 60%;
    height: 80rpx;
    line-height: 80rpx;
    background-color: #a691ff;
    color: #fff;
    font-size: 28rpx;
    border-radius: 8rpx;
  }
}

.empty-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  
  .empty-text {
    font-size: 32rpx;
    color: #999;
    margin-bottom: 30rpx;
  }
  
  .add-btn {
    background-color: #a691ff;
    color: white;
    font-size: 28rpx;
    padding: 16rpx 40rpx;
    border-radius: 8rpx;
    border: none;
    
    &:active {
      background-color: #9582e0;
    }
  }
}

.contact-list {
  padding: 0 30rpx;
  
  .contact-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20rpx 0;
    border-bottom: 2rpx solid #f0f0f0;
    transition: background-color 0.2s ease;
    
    &:active {
      background-color: rgba(0, 0, 0, 0.03);
    }
    
    .left {
      display: flex;
      align-items: center;
      flex: 1;
      
      .avatar {
        width: 88rpx;
        height: 88rpx;
        border-radius: 44rpx;
        margin-right: 20rpx;
        background-color: #f0f0f0;
      }
      
      .info {
        display: flex;
        flex-direction: column;
        
        .name {
          font-size: 30rpx;
          color: #333;
          margin-bottom: 4rpx;
        }
        
        .description, .members {
          font-size: 24rpx;
          color: #999;
        }
      }
    }
    
    .actions {
      .more-btn {
        width: 60rpx;
        height: 60rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        background: none;
        border: none;
        padding: 0;
        margin: 0;
        transition: opacity 0.2s ease;
        
        &::after {
          border: none;
        }
        
        &:active {
          opacity: 0.7;
        }
        
        .fa-icon {
          font-size: 28rpx;
          color: #999;
        }
      }
    }
  }
}

.request-list {
  padding: 0 30rpx;
  
  .request-item {
    padding: 20rpx 0;
    border-bottom: 2rpx solid #f0f0f0;
    transition: background-color 0.2s ease;
    
    &:active {
      background-color: rgba(0, 0, 0, 0.03);
    }
    
    .request-info {
      display: flex;
      margin-bottom: 20rpx;
      
      .avatar {
        width: 88rpx;
        height: 88rpx;
        border-radius: 44rpx;
        margin-right: 20rpx;
        background-color: #f0f0f0;
      }
      
      .details {
        flex: 1;
        
        .user-info {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8rpx;
          
          .name {
            font-size: 30rpx;
            color: #333;
          }
          
          .time {
            font-size: 24rpx;
            color: #999;
          }
        }
        
        .message {
          font-size: 26rpx;
          color: #666;
        }
      }
    }
    
    .request-actions {
      display: flex;
      justify-content: flex-end;
      
      button {
        min-width: 120rpx;
        height: 60rpx;
        line-height: 60rpx;
        font-size: 26rpx;
        margin-left: 20rpx;
        border-radius: 30rpx;
        transition: opacity 0.2s ease;
        
        &:active {
          opacity: 0.8;
        }
        
        &.accept-btn {
          background-color: #a691ff;
          color: white;
          border: none;
        }
        
        &.reject-btn {
          background-color: white;
          color: #999;
          border: 2rpx solid #ddd;
        }
      }
    }
  }
}
</style> 