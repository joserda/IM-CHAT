<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useUserStore } from '@/pinia/user'
import { updateUserInfo, updateAvatar } from '@/api/user'
import { ensureAuthenticated, getTokenFromStorage } from '@/utils/auth'
import AvatarUploader from '@/components/AvatarUploader.vue'
import { chooseAndProcessImage } from '@/utils/file-upload'

const userStore = useUserStore()
const loading = ref(false)
const isLoggedIn = ref(true)

// 用户信息表单
const userForm = reactive({
  nickname: '',
  bio: '',
  gender: ''
})

// 检查登录状态
const checkLoginStatus = () => {
  const hasToken = !!getTokenFromStorage()
  isLoggedIn.value = hasToken
  return hasToken
}

// 初始化用户信息
const initUserInfo = () => {
  // 检查是否登录
  if (!checkLoginStatus()) {
    console.log('用户未登录，无法编辑个人资料')
    uni.showToast({
      title: '请先登录',
      icon: 'none',
      duration: 2000
    })
    
    setTimeout(() => {
      uni.navigateBack()
    }, 2000)
    return
  }
  
  const info = userStore.userInfo
  if (info) {
    userForm.nickname = info.nickname || ''
    userForm.bio = info.bio || ''
    userForm.gender = info.gender || ''
  } else {
    // 如果用户信息不存在，尝试获取
    userStore.fetchUserInfo().then(() => {
      const newInfo = userStore.userInfo
      userForm.nickname = newInfo.nickname || ''
      userForm.bio = newInfo.bio || ''
      userForm.gender = newInfo.gender || ''
    }).catch(err => {
      console.error('获取用户信息失败:', err)
      // 如果是401错误，返回上一页
      if (err.code === 401) {
        uni.navigateBack()
      }
    })
  }
}

// 头像上传成功回调
const handleAvatarSuccess = async (newAvatarUrl) => {
  // 刷新用户信息
  await userStore.fetchUserInfo()
}

// 选择并上传头像
const chooseAndUploadAvatar = async () => {
  if (!checkLoginStatus()) {
    uni.showToast({
      title: "请先登录",
      icon: "none"
    });
    return;
  }
  try {
    const [tempFile] = await uni.chooseImage({
      count: 1,
      sizeType: ["compressed"],
      sourceType: ["album", "camera"]
    });
    loading.value = true;
    await updateAvatar(tempFile.tempFilePaths[0]);
    await userStore.fetchUserInfo();
    uni.showToast({
      title: "头像更新成功",
      icon: "success"
    });
  } catch (error) {
    console.error("上传头像失败:", error);
    if (error.code === 401) {
      return;
    }
    uni.showToast({
      title: "上传头像失败",
      icon: "none"
    });
  } finally {
    loading.value = false;
  }
};

// 保存用户信息
const saveUserInfo = async () => {
  // 检查是否登录
  if (!checkLoginStatus()) {
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
    return
  }
  
  if (!userForm.nickname) {
    uni.showToast({
      title: '请输入昵称',
      icon: 'none'
    })
    return
  }
  
  try {
    loading.value = true
    await updateUserInfo(userForm)
    await userStore.fetchUserInfo()
    
    uni.showToast({
      title: '保存成功',
      icon: 'success'
    })
    
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    console.error('保存用户信息失败:', error)
    
    // 检查是否401错误
    if (error.code === 401) {
      return // 401已由请求拦截器处理
    }
    
    uni.showToast({
      title: '保存失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  initUserInfo()
})
</script>

<template>
  <view class="edit-profile-container">
    <!-- 未登录状态 -->
    <view class="not-logged-in" v-if="!isLoggedIn">
      <text class="login-prompt">您尚未登录</text>
      <button class="login-btn" @tap="() => uni.navigateTo({url: '/pages/login/login'})">
        立即登录
      </button>
    </view>
    
    <!-- 已登录状态 -->
    <template v-else>
      <!-- 头像设置 -->
      <view class="avatar-section">
        <text class="section-title">头像</text>
        <!-- 使用AvatarUploader组件 -->
        <AvatarUploader
          type="user"
          :currentAvatarUrl="userStore.userInfo?.avatarUrl"
          hint="点击更换头像"
          @success="handleAvatarSuccess"
        />
      </view>
      
      <!-- 基本信息表单 -->
      <view class="form-section">
        <view class="form-group">
          <text class="form-label">昵称</text>
          <input 
            type="text" 
            class="form-input" 
            placeholder="请输入昵称" 
            v-model="userForm.nickname"
          />
        </view>
        
        <view class="form-group">
          <text class="form-label">个性签名</text>
          <textarea 
            class="form-textarea" 
            placeholder="介绍一下自己吧" 
            v-model="userForm.bio"
            maxlength="50"
          />
        </view>
        
        <view class="form-group">
          <text class="form-label">性别</text>
          <radio-group class="radio-group" @change="e => userForm.gender = e.detail.value">
            <label class="radio-label">
              <radio value="male" color="#a691ff" :checked="userForm.gender === 'male'" />
              <text>男</text>
            </label>
            <label class="radio-label">
              <radio value="female" color="#a691ff" :checked="userForm.gender === 'female'" />
              <text>女</text>
            </label>
            <label class="radio-label">
              <radio value="" color="#a691ff" :checked="userForm.gender === ''" />
              <text>不展示</text>
            </label>
          </radio-group>
        </view>
      </view>
      
      <!-- 保存按钮 -->
      <button 
        class="save-btn" 
        :loading="loading" 
        @tap="saveUserInfo"
      >保存修改</button>
    </template>
  </view>
</template>

<style>
.edit-profile-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding-top: calc(var(--status-bar-height) + 10rpx); /* 增加顶部安全区域 */
}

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

.avatar-section {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.section-title {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 20rpx;
  display: block;
}

.avatar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.avatar {
  width: 160rpx;
  height: 160rpx;
  border-radius: 80rpx;
  margin-bottom: 20rpx;
}

.change-text {
  font-size: 26rpx;
  color: #a691ff;
}

.form-section {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 40rpx;
}

.form-group {
  margin-bottom: 30rpx;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 20rpx;
  display: block;
}

.form-input {
  width: 100%;
  height: 80rpx;
  border: 2rpx solid #e5e5e5;
  border-radius: 8rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.form-textarea {
  width: 100%;
  height: 160rpx;
  border: 2rpx solid #e5e5e5;
  border-radius: 8rpx;
  padding: 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.radio-group {
  display: flex;
  gap: 40rpx;
}

.radio-label {
  display: flex;
  align-items: center;
  font-size: 28rpx;
}

.save-btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background-color: #a691ff;
  color: #fff;
  font-size: 32rpx;
  border-radius: 8rpx;
  margin-top: 20rpx;
}
</style>