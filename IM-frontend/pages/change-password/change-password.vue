<template>
  <view class="change-password-container">
    <view class="change-password-header">
      <text class="change-password-title">修改密码</text>
    </view>

    <!-- 修改密码表单 -->
    <view class="change-password-form">
      <!-- 原密码输入框 -->
      <view class="form-group">
        <text class="form-label">当前密码</text>
        <input
          type="password"
          class="form-input"
          placeholder="请输入当前密码"
          v-model="formData.oldPassword"
        />
      </view>

      <!-- 新密码输入框 -->
      <view class="form-group">
        <text class="form-label">新密码</text>
        <input
          type="password"
          class="form-input"
          placeholder="请输入新密码"
          v-model="formData.newPassword"
        />
      </view>

      <!-- 确认新密码输入框 -->
      <view class="form-group">
        <text class="form-label">确认新密码</text>
        <input
          type="password"
          class="form-input"
          placeholder="请再次输入新密码"
          v-model="formData.confirmPassword"
        />
      </view>

      <!-- 密码复杂度提示 -->
      <view class="password-tips">
        <text class="tips-text">密码必须包含大小写字母和数字，长度6-20位</text>
      </view>

      <!-- 提交按钮 -->
      <button 
        class="submit-btn" 
        :loading="loading" 
        @click="changePassword"
      >修改密码</button>

      <!-- 忘记密码链接 -->
      <view class="forgot-link">
        <text>忘记当前密码？</text>
        <view class="link" @click="goToForgotPassword"><text>使用邮箱重置密码</text></view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { updatePassword } from '@/api/user.js'
import { useUserStore } from '@/pinia/user.js'

// 用户状态管理
const userStore = useUserStore()

// 表单数据
const formData = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 状态变量
const loading = ref(false)

// 验证密码格式
const validatePassword = () => {
  if (!formData.oldPassword) {
    uni.showToast({
      title: '请输入当前密码',
      icon: 'none'
    })
    return false
  }
  
  if (!formData.newPassword) {
    uni.showToast({
      title: '请输入新密码',
      icon: 'none'
    })
    return false
  }
  
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{6,20}$/
  if (!passwordRegex.test(formData.newPassword)) {
    uni.showToast({
      title: '密码必须包含大小写字母和数字，长度6-20位',
      icon: 'none'
    })
    return false
  }
  
  if (formData.newPassword !== formData.confirmPassword) {
    uni.showToast({
      title: '两次密码输入不一致',
      icon: 'none'
    })
    return false
  }
  
  return true
}

// 修改密码
const changePassword = async () => {
  if (!validatePassword()) {
    return
  }
  
  try {
    loading.value = true
    
    // 调用修改密码API
    await updatePassword(formData.oldPassword, formData.newPassword)
    
    uni.showToast({
      title: '密码修改成功',
      icon: 'success'
    })
    
    // 重置表单
    formData.oldPassword = ''
    formData.newPassword = ''
    formData.confirmPassword = ''
    
    // 延迟后返回上一页
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    uni.showToast({
      title: error.message || '密码修改失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 跳转到忘记密码页面
const goToForgotPassword = () => {
  uni.navigateTo({
    url: '/pages/forgot-password/forgot-password'
  })
}
</script>

<style lang="scss" scoped>
.change-password-container {
  min-height: 100vh;
  padding: 40rpx;
  background-color: #f8f8f8;
  box-sizing: border-box;
}

.change-password-header {
  margin: 60rpx 0;
  text-align: center;

  .change-password-title {
    font-size: 48rpx;
    font-weight: bold;
    color: #333;
  }
}

.change-password-form {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
  margin: 0 auto;
  max-width: 600rpx;
}

.form-group {
  margin-bottom: 30rpx;

  .form-label {
    font-size: 28rpx;
    color: #333;
    margin-bottom: 16rpx;
    display: block;
  }

  .form-input {
    width: 100%;
    height: 88rpx;
    background-color: #f8f8f8;
    border-radius: 12rpx;
    padding: 0 24rpx;
    font-size: 28rpx;
    color: #333;
    border: 2rpx solid #e5e5e5;
    box-sizing: border-box;

    &:focus {
      border-color: #a691ff;
    }
  }
}

.password-tips {
  margin-bottom: 30rpx;
  
  .tips-text {
    font-size: 24rpx;
    color: #999;
  }
}

.submit-btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background-color: #a691ff;
  color: #fff;
  font-size: 32rpx;
  border-radius: 12rpx;
  margin: 40rpx 0;
  text-align: center;
  border: none;

  &:active {
    opacity: 0.8;
  }

  &:disabled {
    background-color: #ccc;
  }
}

.forgot-link {
  text-align: center;
  font-size: 28rpx;
  color: #666;
  margin-top: 20rpx;

  .link {
    display: inline;
    color: #a691ff;
    margin-left: 10rpx;
  }
}
</style> 