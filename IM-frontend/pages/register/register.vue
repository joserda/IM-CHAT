<script setup>
import { ref, reactive } from 'vue'
import { register, requestEmailCode } from '@/api/user'

// 注册表单
const registerForm = reactive({
  email: '',
  verificationCode: '',
  password: '',
  nickname: ''
})

// 状态控制
const loading = ref(false)
const countDown = ref(0) // 验证码倒计时

// 发送验证码
const sendCode = async () => {
  // 邮箱验证
  if (!registerForm.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
    uni.showToast({
      title: '请输入有效的邮箱地址',
      icon: 'none'
    })
    return
  }
  
  try {
    await requestEmailCode(registerForm.email)
    uni.showToast({
      title: '验证码已发送',
      icon: 'success'
    })
    
    // 开始倒计时
    countDown.value = 60
    const timer = setInterval(() => {
      countDown.value--
      if (countDown.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  } catch (error) {
    console.error('发送验证码失败:', error)
    uni.showToast({
      title: error.message || '发送验证码失败',
      icon: 'none'
    })
  }
}

// 提交注册
const handleRegister = async () => {
  // 表单验证
  if (!registerForm.email || !registerForm.verificationCode || !registerForm.password) {
    uni.showToast({
      title: '请填写完整注册信息',
      icon: 'none'
    })
    return
  }
  
  try {
    loading.value = true
    await register(registerForm)
    uni.showToast({
      title: '注册成功',
      icon: 'success'
    })
    // 注册成功后跳转到登录页
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    console.error('注册失败:', error)
    uni.showToast({
      title: error.message || '注册失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 返回登录页
const goToLogin = () => {
  uni.navigateBack()
}
</script>

<template>
  <view class="register-container">
    <view class="register-box">
      <view class="register-header">
        <text class="register-title">注册账号</text>
      </view>
      
      <view class="form-group">
        <text class="form-label">邮箱地址</text>
        <input 
          type="text" 
          class="form-input" 
          placeholder="yourname@example.com" 
          v-model="registerForm.email"
        />
      </view>
      
      <view class="form-group">
        <text class="form-label">验证码</text>
        <view class="code-input-group">
          <input 
            type="text" 
            class="form-input code-input" 
            placeholder="请输入验证码" 
            v-model="registerForm.verificationCode"
          />
          <button 
            class="code-btn" 
            :disabled="countDown > 0"
            @tap="sendCode"
          >
            {{ countDown > 0 ? `${countDown}s` : '获取验证码' }}
          </button>
        </view>
      </view>
      
      <view class="form-group">
        <text class="form-label">设置密码</text>
        <input 
          type="password" 
          class="form-input" 
          placeholder="请设置登录密码" 
          v-model="registerForm.password"
        />
      </view>
      
      <view class="form-group">
        <text class="form-label">昵称 (选填)</text>
        <input 
          type="text" 
          class="form-input" 
          placeholder="请输入昵称" 
          v-model="registerForm.nickname"
        />
      </view>
      
      <button 
        class="submit-btn" 
        :loading="loading" 
        @tap="handleRegister"
      >立即注册</button>
      
      <view class="login-link" @tap="goToLogin">
        已有账号？立即登录
      </view>
    </view>
  </view>
</template>

<style>
.register-container {
  min-height: 100vh;
  padding: 40rpx;
  background-color: #f8f9fa;
  display: flex;
  align-items: center;
}

.register-box {
  width: 100%;
  background-color: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.register-header {
  margin-bottom: 60rpx;
  text-align: center;
}

.register-title {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
}

.form-group {
  margin-bottom: 30rpx;
}

.form-label {
  display: block;
  font-size: 28rpx;
  color: #666;
  margin-bottom: 10rpx;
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

.code-input-group {
  display: flex;
  gap: 20rpx;
}

.code-input {
  flex: 1;
}

.code-btn {
  width: 200rpx;
  height: 80rpx;
  line-height: 80rpx;
  font-size: 26rpx;
  color: #fff;
  background-color: #a691ff;
  border-radius: 8rpx;
  padding: 0;
}

.code-btn[disabled] {
  background-color: #ccc;
}

.submit-btn {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background-color: #a691ff;
  color: #fff;
  font-size: 32rpx;
  border-radius: 8rpx;
  margin-top: 40rpx;
}

.login-link {
  text-align: center;
  margin-top: 30rpx;
  color: #a691ff;
  font-size: 28rpx;
}
</style>