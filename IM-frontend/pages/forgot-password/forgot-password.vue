<template>
  <view class="forgot-container">
    <view class="forgot-header">
      <text class="forgot-title">重置密码</text>
      <text class="forgot-subtitle">请输入您的注册邮箱来重置密码</text>
    </view>

    <!-- 重置密码表单 -->
    <view class="forgot-form">
      <!-- 步骤指示器 -->
      <view class="steps">
        <view :class="['step', currentStep >= 1 ? 'active' : '']">
          <text class="step-number">1</text>
          <text class="step-text">验证邮箱</text>
        </view>
        <view class="step-line"></view>
        <view :class="['step', currentStep >= 2 ? 'active' : '']">
          <text class="step-number">2</text>
          <text class="step-text">设置新密码</text>
        </view>
        <view class="step-line"></view>
        <view :class="['step', currentStep >= 3 ? 'active' : '']">
          <text class="step-number">3</text>
          <text class="step-text">完成</text>
        </view>
      </view>

      <!-- 步骤1：验证邮箱 -->
      <view v-if="currentStep === 1">
        <!-- 邮箱输入框 -->
        <view class="form-group">
          <text class="form-label">邮箱地址</text>
          <input
            type="text"
            class="form-input"
            placeholder="请输入您的注册邮箱"
            v-model="formData.email"
          />
        </view>

        <!-- 验证码输入框 -->
        <view class="form-group">
          <text class="form-label">验证码</text>
          <view class="code-input-group">
            <input
              type="text"
              class="form-input code-input"
              placeholder="请输入验证码"
              v-model="formData.code"
            />
            <button 
              class="send-code-btn" 
              :disabled="codeSending || countdown > 0"
              @click="sendVerificationCode"
            >
              <text>{{ countdown > 0 ? `${countdown}s后重试` : '发送验证码' }}</text>
            </button>
          </view>
        </view>

        <!-- 下一步按钮 -->
        <button 
          class="submit-btn" 
          :loading="loading" 
          @click="verifyEmailCode"
        >验证并继续</button>
      </view>

      <!-- 步骤2：设置新密码 -->
      <view v-if="currentStep === 2">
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
          @click="resetPassword"
        >重置密码</button>
      </view>

      <!-- 步骤3：完成 -->
      <view v-if="currentStep === 3" class="success-view">
        <view class="success-icon">
          <text class="fa-icon">&#xf00c;</text>
        </view>
        <text class="success-text">密码重置成功</text>
        <text class="success-desc">您的密码已经重置，请使用新密码登录</text>
        
        <button 
          class="submit-btn" 
          @click="goToLogin"
        >返回登录</button>
      </view>

      <!-- 返回登录 -->
      <view v-if="currentStep < 3" class="back-link">
        <text>已有账号？</text>
        <view class="link" @click="goToLogin"><text>返回登录</text></view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { requestEmailCode, verifyEmailCode as verifyEmailCodeApi, resetPassword as resetPasswordApi } from '@/api/user.js'

// 当前步骤
const currentStep = ref(1)

// 表单数据
const formData = reactive({
  email: '',
  code: '',
  newPassword: '',
  confirmPassword: ''
})

// 状态变量
const loading = ref(false)
const codeSending = ref(false)
const countdown = ref(0)

// 验证邮箱格式
const validateEmail = (email) => {
  if (!email || email.trim() === '') {
    uni.showToast({
      title: '请输入邮箱地址',
      icon: 'none'
    })
    return false
  }
  const emailRegex = /^[\w-]+(\.[\w-]+)*@[\w-]+(\.[\w-]+)+$/
  const isValid = emailRegex.test(email)
  if (!isValid) {
    uni.showToast({
      title: '请输入正确的邮箱格式',
      icon: 'none'
    })
    return false
  }
  return true
}

// 验证密码格式
const validatePassword = () => {
  if (!formData.newPassword) {
    uni.showToast({
      title: '请输入新密码',
      icon: 'none'
    })
    return false
  }
  
  // 确保密码格式与后端验证一致：必须包含大小写字母和数字，长度6-20位
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{6,20}$/
  if (!passwordRegex.test(formData.newPassword)) {
    uni.showToast({
      title: '密码必须包含大小写字母和数字，长度6-20位',
      icon: 'none',
      duration: 3000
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

// 发送验证码
const sendVerificationCode = async () => {
  if (!validateEmail(formData.email)) {
    return
  }

  if (codeSending.value || countdown.value > 0) {
    return
  }

  try {
    codeSending.value = true
    await requestEmailCode(formData.email)
    
    uni.showToast({
      title: '验证码已发送',
      icon: 'success'
    })
    
    // 开始倒计时
    countdown.value = 60
    const timer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  } catch (error) {
    uni.showToast({
      title: error.message || '验证码发送失败',
      icon: 'none'
    })
  } finally {
    codeSending.value = false
  }
}

// 验证邮箱和验证码
const verifyEmailCode = async () => {
  if (!validateEmail(formData.email)) {
    return
  }
  
  if (!formData.code) {
    uni.showToast({
      title: '请输入验证码',
      icon: 'none'
    })
    return
  }
  
  try {
    loading.value = true
    
    // 验证码检查
    await verifyEmailCodeApi(formData.email, formData.code)
    
    // 验证通过，进入下一步
    currentStep.value = 2
  } catch (error) {
    uni.showToast({
      title: error.message || '验证码验证失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 重置密码
const resetPassword = async () => {
  if (!validatePassword()) {
    return
  }
  
  try {
    loading.value = true
    
    // 调用重置密码API，使用步骤1中验证过的email和code
    await resetPasswordApi(formData.email, formData.code, formData.newPassword)
    
    // 重置成功，进入完成步骤
    currentStep.value = 3
  } catch (error) {
    // 显示具体错误信息，帮助调试
    console.error('重置密码失败:', error)
    uni.showToast({
      title: error.message || '密码重置失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 跳转到登录页面
const goToLogin = () => {
  uni.redirectTo({
    url: '/pages/login/login'
  })
}
</script>

<style lang="scss" scoped>
.forgot-container {
  min-height: 100vh;
  padding: 40rpx;
  background-color: #f8f8f8;
  box-sizing: border-box;
}

.forgot-header {
  margin: 60rpx 0;
  text-align: center;

  .forgot-title {
    font-size: 48rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 20rpx;
  }
  
  .forgot-subtitle {
    font-size: 28rpx;
    color: #666;
  }
}

.forgot-form {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
  margin: 0 auto;
  max-width: 600rpx;
}

.steps {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 40rpx;
  
  .step {
    display: flex;
    flex-direction: column;
    align-items: center;
    
    .step-number {
      width: 60rpx;
      height: 60rpx;
      border-radius: 50%;
      background-color: #e0e0e0;
      color: #fff;
      font-size: 28rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 10rpx;
    }
    
    .step-text {
      font-size: 24rpx;
      color: #999;
    }
    
    &.active {
      .step-number {
        background-color: #a691ff;
      }
      
      .step-text {
        color: #a691ff;
      }
    }
  }
  
  .step-line {
    flex: 1;
    height: 2rpx;
    background-color: #e0e0e0;
    margin: 0 10rpx;
    max-width: 60rpx;
  }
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

.code-input-group {
  display: flex;
  gap: 20rpx;

  .code-input {
    flex: 1;
  }

  .send-code-btn {
    width: 200rpx;
    height: 88rpx;
    line-height: 88rpx;
    font-size: 24rpx;
    color: #fff;
    background-color: #a691ff;
    border-radius: 12rpx;
    text-align: center;
    border: none;

    &:disabled {
      background-color: #ccc;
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

.back-link {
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

.success-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40rpx 0;
  
  .success-icon {
    width: 120rpx;
    height: 120rpx;
    border-radius: 50%;
    background-color: #a691ff;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 30rpx;
    
    .fa-icon {
      color: #fff;
      font-size: 60rpx;
    }
  }
  
  .success-text {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 16rpx;
  }
  
  .success-desc {
    font-size: 28rpx;
    color: #666;
    text-align: center;
    margin-bottom: 40rpx;
  }
}
</style> 