<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useUserStore } from '@/pinia/user'
import { ensureAuthenticated, getTokenFromStorage } from '@/utils/auth'
import { getFullImageUrl } from '@/config/file-config'
import { baseUrl } from '@/utils/request'
import CustomTabBar from '@/components/CustomTabBar.vue'

const userStore = useUserStore()
const userInfo = ref(null)
const isLoading = ref(true)

// 获取用户信息
const getUserInfo = async () => {
  try {
    isLoading.value = true
    
    // 检查用户是否已登录
    if (!getTokenFromStorage()) {
      console.log('用户未登录，显示登录界面')
      isLoading.value = false
      return
    }
    
    try {
      console.log('尝试获取用户信息')
      await userStore.fetchUserInfo()
      userInfo.value = userStore.userInfo
      console.log('获取用户信息成功:', userInfo.value)
    } catch (error) {
      console.error('获取用户信息失败:', error)
      
      // 如果是401未授权错误，则静默处理，不显示提示，因为request.js已经处理了
      if (error.code === 401) {
        console.log('401错误，已由request拦截器处理')
        return
      }
      
      // 其他错误显示提示，但不跳转
      uni.showToast({
        title: '获取用户信息失败，请下拉刷新重试',
        icon: 'none',
        duration: 2000
      })
      
      // 设置默认用户信息
      userInfo.value = {
        nickname: '加载失败',
        email: userStore.userInfo.email || '请重试',
        bio: '获取信息失败，请下拉刷新'
      }
    }
  } finally {
    isLoading.value = false
    // 停止下拉刷新动画
    uni.stopPullDownRefresh()
  }
}

// 获取头像完整URL
const getAvatarUrl = (url) => {
  if (!url) return '/static/default-avatar.png'
  return getFullImageUrl(url, baseUrl)
}

// 跳转到编辑资料页面
const goToEditProfile = () => {
  if (!ensureAuthenticated()) return
  
  uni.navigateTo({
    url: '/pages/me/edit-profile'
  })
}

// 导航到设置页面
const navigateToSettings = () => {
  // 后续可以添加设置页面的跳转逻辑
  uni.showToast({
    title: '设置功能即将上线',
    icon: 'none'
  })
}

// 前往修改密码页面
const goToChangePassword = () => {
  if (!ensureAuthenticated()) return
  
  uni.navigateTo({
    url: '/pages/change-password/change-password'
  })
}

// 退出登录
const handleLogout = async () => {
  try {
    await userStore.logout()
    uni.reLaunch({
      url: '/pages/login/login'
    })
  } catch (error) {
    console.error('退出登录失败:', error)
    uni.showToast({
      title: '退出登录失败',
      icon: 'none'
    })
  }
}

// 页面加载时获取用户信息
onMounted(() => {
  getUserInfo()
})

// 页面卸载
onUnmounted(() => {
  // 清理资源
})

// 定义页面生命周期钩子 - 这是uni-app特有的写法
defineExpose({
  onPullDownRefresh() {
    console.log('触发下拉刷新')
    getUserInfo()
  },
  
  onShow() {
    console.log('页面显示，刷新用户信息')
    getUserInfo()
  }
})
</script>

<template>
  <view class="me-container tabbar-page-fix">
    <!-- 自定义导航栏 -->
    <view class="header">
      <view class="title">个人中心</view>
      <view class="header-right">
        <text class="fa-icon" @tap="navigateToSettings">&#xf013;</text>
      </view>
    </view>

    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading">
      <text>加载中...</text>
    </view>
    
    <!-- 未登录状态显示登录提示 -->
    <view class="not-logged-in" v-else-if="!userStore.isLoggedIn">
      <text class="login-prompt">您尚未登录</text>
      <button class="login-btn" @tap="() => uni.navigateTo({url: '/pages/login/login'})">
        立即登录
      </button>
    </view>
    
    <!-- 已登录状态显示个人信息 -->
    <template v-else>
      <!-- 个人信息卡片 -->
      <view class="user-card">
        <view class="user-info">
          <image 
            class="avatar" 
            :src="getAvatarUrl(userInfo?.avatarUrl)" 
            mode="aspectFill"
          />
          <view class="user-details">
            <text class="nickname">{{ userInfo?.nickname || '未设置昵称' }}</text>
            <text class="email">{{ userInfo?.email }}</text>
            <text class="signature">{{ userInfo?.bio || '这个人很懒，什么都没写~' }}</text>
          </view>
        </view>
        <button class="edit-btn" @tap="goToEditProfile">编辑资料</button>
      </view>
      
      <!-- 设置列表 -->
      <view class="settings-list">
        <view class="settings-group">
          <view class="settings-item" @tap="goToChangePassword">
            <text class="item-label">修改密码</text>
            <text class="item-arrow">></text>
          </view>
          <view class="settings-item">
            <text class="item-label">隐私设置</text>
            <text class="item-arrow">></text>
          </view>
          <view class="settings-item">
            <text class="item-label">消息通知</text>
            <text class="item-arrow">></text>
          </view>
        </view>
        
        <view class="settings-group">
          <view class="settings-item">
            <text class="item-label">关于我们</text>
            <text class="item-arrow">></text>
          </view>
          <view class="settings-item">
            <text class="item-label">帮助与反馈</text>
            <text class="item-arrow">></text>
          </view>
        </view>
      </view>
      
      <!-- 退出登录按钮 -->
      <button class="logout-btn" @tap="handleLogout">退出登录</button>
    </template>

    <!-- 自定义底部标签栏 -->
    <custom-tab-bar :currentIndex="3" class="tab-bar-fixed" />
  </view>
</template>

<style lang="scss" scoped>
.me-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding: 0;
  padding-bottom: calc(110rpx + env(safe-area-inset-bottom)); /* 修改为与其他页面一致 */
  box-sizing: border-box;
  position: relative; /* 添加相对定位 */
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
  margin-bottom: 20rpx;
  /* 添加性能优化 */
  will-change: transform;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
}

.title {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
}

.fa-icon {
  font-size: 38rpx;
  color: #666;
}

.loading-container,
.not-logged-in {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
}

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

.user-card {
  background-color: #fff;
  border-radius: 12rpx;
  padding: 30rpx;
  margin: 0 20rpx 30rpx 20rpx;
  box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.05);
}

.user-info {
  display: flex;
  margin-bottom: 30rpx;
}

.avatar {
  width: 150rpx;
  height: 150rpx;
  border-radius: 15rpx;
  margin-right: 30rpx;
  flex-shrink: 0;
  background-color: #f0f0f0;
  border: 2rpx solid #eee;
}

.user-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
}

.nickname {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 6rpx;
}

.email {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 10rpx;
}

.signature {
  font-size: 28rpx;
  color: #999;
  line-height: 1.5;
}

.edit-btn {
  background-color: #f5f5f5;
  color: #666;
  font-size: 28rpx;
  padding: 16rpx 0;
  border-radius: 8rpx;
  text-align: center;
  border: none;
}

.settings-list {
  margin: 0 20rpx 50rpx 20rpx;
}

.settings-group {
  background-color: #fff;
  border-radius: 12rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.05);
  overflow: hidden;
}

.settings-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 2rpx solid #f5f5f5;
  transition: background-color 0.2s ease;
  
  &:active {
    background-color: rgba(0, 0, 0, 0.05);
  }
}

.settings-item:last-child {
  border-bottom: none;
}

.item-label {
  font-size: 30rpx;
  color: #333;
}

.item-arrow {
  font-size: 30rpx;
  color: #ccc;
}

.logout-btn {
  background-color: #fff;
  color: #ff6b6b;
  font-size: 32rpx;
  padding: 25rpx 0;
  border-radius: 12rpx;
  text-align: center;
  margin: 0 20rpx 60rpx 20rpx;
  border: none;
  box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.05);
}
</style>