<template>
  <view class="login-container">
    <view class="login-header">
      <text class="login-title">登录到 IM Chat</text>
    </view>

    <!-- 登录表单 -->
    <view class="login-form">
      <!-- 切换登录方式 -->
      <view class="login-type-switch">
        <view 
          :class="['switch-item', loginType === 'password' ? 'active' : '']"
          @click="switchLoginType('password')"
        ><text>密码登录</text></view>
        <view 
          :class="['switch-item', loginType === 'code' ? 'active' : '']"
          @click="switchLoginType('code')"
        ><text>验证码登录</text></view>
      </view>

      <!-- 邮箱输入框 -->
      <view class="form-group">
        <text class="form-label">邮箱地址</text>
        <input
          type="text"
          class="form-input"
          placeholder="请输入你的邮箱或用户名"
          v-model="loginForm.email"
        />
      </view>

      <!-- 密码输入框 - 密码登录模式 -->
      <view class="form-group" v-if="loginType === 'password'">
        <text class="form-label">密码</text>
        <input
          type="password"
          class="form-input"
          placeholder="请输入密码"
          v-model="loginForm.password"
        />
        <view class="forgot-password" @click="goToForgotPassword"><text>忘记密码？</text></view>
      </view>

      <!-- 验证码输入框 - 验证码登录模式 -->
      <view class="form-group" v-else>
        <text class="form-label">验证码</text>
        <view class="code-input-group">
          <input
            type="text"
            class="form-input code-input"
            placeholder="请输入验证码"
            v-model="loginForm.code"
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

      <!-- 记住账号选项 - 仅密码登录模式显示 -->
      <view class="remember-me" v-if="loginType === 'password'" @click="toggleRememberMe">
        <checkbox 
          :value="loginForm.rememberMe" 
          :checked="loginForm.rememberMe" 
        />
        <text class="remember-text">记住账号</text>
      </view>

      <!-- 登录按钮 -->
      <button 
        class="submit-btn" 
        :loading="loading" 
        @click="handleLogin"
      >立即登录</button>

      <!-- 分隔线 -->
      <view class="divider">
        <text class="divider-text">或者</text>
      </view>

      <!-- 社交登录 -->
      <view class="social-login">
        <view class="social-icon" @click="handleSocialLogin('email')">
          <text class="iconfont icon-email fa-icon">&#xf0e0;</text>
        </view>
        <view class="social-icon" @click="handleSocialLogin('phone')">
          <text class="iconfont icon-phone fa-icon">&#xf095;</text>
        </view>
      </view>

      <!-- 注册链接 -->
      <view class="register-link">
        <text>还没有账号？</text>
        <view class="link" @click="goToRegister"><text>立即注册</text></view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useUserStore } from '@/pinia/user.js'

// 导入API函数
import { login, loginWithCode, requestEmailCode } from '@/api/user.js'

// 用户状态管理
const userStore = useUserStore()

// 登录类型：password-密码登录，code-验证码登录
const loginType = ref('password')

// 切换登录类型的方法
const switchLoginType = (type) => {
  loginType.value = type
}

// 登录表单数据
const loginForm = reactive({
  email: '',
  password: '',
  code: '',
  rememberMe: false
})

// 切换记住我状态
const toggleRememberMe = () => {
  loginForm.rememberMe = !loginForm.rememberMe
}

// 获取存储的账号信息
onMounted(() => {
  try {
    const savedEmail = uni.getStorageSync('rememberedEmail')
    if (savedEmail) {
      loginForm.email = savedEmail
      loginForm.rememberMe = true
    }
  } catch (e) {
    console.error('获取存储账号失败:', e)
  }
})

// 重置表单数据
const resetForm = () => {
  loginForm.password = ''
  loginForm.code = ''
  // 如果启用了记住账号，不清除email字段
  if (!loginForm.rememberMe) {
    loginForm.email = ''
  }
}

// 监听登录类型变化
watch(loginType, (newType) => {
  // 切换登录方式时重置相关字段
  if (newType === 'password') {
    loginForm.code = ''
  } else {
    loginForm.password = ''
  }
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
  //登录接口可选择用户名或邮箱进行登录
  // const emailRegex = /^[\w-]+(\.[\w-]+)*@[\w-]+(\.[\w-]+)+$/
  // const isValid = emailRegex.test(email)
  // if (!isValid) {
  //   uni.showToast({
  //     title: '请输入正确的邮箱格式',
  //     icon: 'none'
  //   })
  //   return false
  // }
  return true
}

// 发送验证码
const sendVerificationCode = async () => {
  if (!loginForm.email) {
    uni.showToast({
      title: '请输入邮箱地址',
      icon: 'none'
    })
    return
  }

  if (!validateEmail(loginForm.email)) {
    uni.showToast({
      title: '请输入正确的邮箱格式',
      icon: 'none'
    })
    return
  }

  if (codeSending.value || countdown.value > 0) {
    return
  }

  try {
    codeSending.value = true
    await requestEmailCode(loginForm.email)
    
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

// 登录方法
const handleLogin = async () => {
  // 验证表单
  if (!loginForm.email) {
    uni.showToast({
      title: '请输入邮箱地址',
      icon: 'none'
    })
    return
  }

  if (loginType.value === 'password') {
    if (!loginForm.password) {
      uni.showToast({
        title: '请输入密码',
        icon: 'none'
      })
      return
    }
  } else {
    if (!loginForm.code) {
      uni.showToast({
        title: '请输入验证码',
        icon: 'none'
      })
      return
    }
  }

  try {
    loading.value = true

    // 如果启用了记住账号，保存到本地存储
    if (loginForm.rememberMe && loginForm.email) {
      uni.setStorageSync('rememberedEmail', loginForm.email)
    } else {
      uni.removeStorageSync('rememberedEmail')
    }

    let result
    if (loginType.value === 'password') {
      // 使用密码登录，通过userStore进行登录
      result = await userStore.login({
        email: loginForm.email,
        password: loginForm.password
      })
    } else {
      // 使用验证码登录
      try {
        result = await loginWithCode(loginForm.email, loginForm.code)
        
        if (result && result.token) {
          // 设置token到全局状态
          userStore.setToken(result.token)
          
          // 如果返回了用户信息，也设置到全局状态
          if (result.user) {
            userStore.setUserInfo(result.user)
          } else {
            // 尝试获取用户信息
            await userStore.fetchUserInfo()
          }
        } else {
          throw new Error('验证码登录失败，未获取到授权信息')
        }
      } catch (codeLoginError) {
        console.error('验证码登录错误:', codeLoginError)
        throw new Error(codeLoginError.message || '验证码登录失败')
      }
    }

    // 登录成功提示
    uni.showToast({
      title: '登录成功',
      icon: 'success',
      duration: 1500
    })
    
    // 给后端足够时间处理token
    await new Promise(resolve => setTimeout(resolve, 500))

    // 重置表单
    resetForm()

    // 跳转到消息列表页面
    setTimeout(() => {
      uni.switchTab({
        url: '/pages/message-list/message-list',
        success: () => console.log('跳转成功'),
        fail: (err) => console.error('跳转失败', err)
      })
    }, 500)
  } catch (error) {
    console.error('登录失败:', error)
    uni.showToast({
      title: error.message || '登录失败',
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

// 处理社交登录
const handleSocialLogin = (type) => {
  uni.showToast({
    title: `${type}登录功能开发中`,
    icon: 'none'
  })
}

// 跳转到注册页面
const goToRegister = () => {
  uni.navigateTo({
    url: '/pages/register/register'
  })
}
</script>

<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  padding: 40rpx;
  background-color: #f8f8f8;
  box-sizing: border-box;
}

.login-header {
  margin: 60rpx 0;
  text-align: center;

  .login-title {
    font-size: 48rpx;
    font-weight: bold;
    color: #333;
  }
}

.login-form {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 40rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
  margin: 0 auto;
  max-width: 600rpx;
}

.login-type-switch {
  display: flex;
  justify-content: center;
  margin-bottom: 40rpx;

  .switch-item {
    padding: 20rpx 40rpx;
    font-size: 28rpx;
    color: #666;
    position: relative;

    &.active {
      color: #a691ff;
      font-weight: bold;

      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 40rpx;
        height: 4rpx;
        background-color: #a691ff;
        border-radius: 2rpx;
      }
    }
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

  .forgot-password {
    font-size: 24rpx;
    color: #a691ff;
    text-align: right;
    margin-top: 16rpx;
    display: block;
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

.remember-me {
  display: flex;
  align-items: center;
  margin-bottom: 30rpx;

  .remember-text {
    font-size: 24rpx;
    color: #666;
    margin-left: 12rpx;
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

.divider {
  position: relative;
  text-align: center;
  margin: 30rpx 0;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    width: calc(50% - 80rpx);
    height: 2rpx;
    background-color: #e5e5e5;
  }

  &::before {
    left: 0;
  }

  &::after {
    right: 0;
  }

  .divider-text {
    background-color: #fff;
    padding: 0 20rpx;
    color: #999;
    font-size: 24rpx;
  }
}

.social-login {
  display: flex;
  justify-content: center;
  gap: 40rpx;
  margin: 30rpx 0;
}

.social-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background-color: #f8f8f8;
  display: flex;
  align-items: center;
  justify-content: center;

  .iconfont {
    font-size: 40rpx;
    color: #666;
  }
}

.register-link {
  font-size: 28rpx;
  margin-top: 40rpx;
  display: flex;
  justify-content: center;
  align-items: center;

  .link {
    color: #a691ff;
    margin-left: 10rpx;
  }
}
</style>