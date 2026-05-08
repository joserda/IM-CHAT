import { defineStore } from 'pinia'
import { ref } from 'vue'
import { login as loginApi, getCurrentUser, logout as logoutApi } from '@/api/user'
import { getTokenFromStorage, saveTokenToStorage, clearTokenFromStorage } from '@/utils/auth'
import { formatPreciseId } from '@/utils/request'

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref('')
  const userInfo = ref({})
  const isLoggedIn = ref(false)
  
  // 初始化: 从本地存储恢复状态
  const initFromStorage = () => {
    const storedToken = getTokenFromStorage()
    if (storedToken) {
      // 存储纯token，不需要处理Bearer前缀
      token.value = storedToken
      isLoggedIn.value = true
      
      fetchUserInfo().catch(err => {
        console.error('Failed to fetch user info during initialization:', err)
        // 如果获取用户信息失败，可能是token已过期
        // 此处不清除token，让request拦截器处理401响应
      })
    }
  }
  
  // 设置token
  const setToken = (newToken) => {
    if (!newToken) {
      console.warn('尝试设置空token')
      return
    }
    
    // 确保存储纯token（不带Bearer前缀）
    let tokenValue = newToken.trim()
    if (tokenValue.startsWith('Bearer ')) {
      tokenValue = tokenValue.substring(7).trim()
    }
    
    token.value = tokenValue
    isLoggedIn.value = true
    saveTokenToStorage(tokenValue)
  }
  
  // 设置用户信息
  const setUserInfo = (info) => {
    // 处理用户ID精度问题
    if (info && info.id) {
      // 确保ID是精确的字符串
      const preciseId = formatPreciseId(info.id)
      userInfo.value = {
        ...info,
        id: preciseId,
        // 存储原始ID的副本，用于调试
        _originalId: info.id
      }
      console.log(`用户ID精度处理: 原始ID=${info.id}, 精确ID=${preciseId}`)
    } else {
      userInfo.value = info
    }
  }
  
  // 清除用户信息
  const clearUserInfo = () => {
    token.value = ''
    userInfo.value = {}
    isLoggedIn.value = false
    clearTokenFromStorage()
  }
  
  // 登录方法
  const login = async (loginData) => {
    try {
      const result = await loginApi(loginData)
      console.log('登录API返回结果:', result)
      
      // 设置token
      setToken(result.token)
      
      // 设置基础用户信息 (如果API返回了)
      if (result.user) {
        // 处理用户ID精度问题
        const userData = {
          id: result.user.id,
          username: result.user.username,
          nickname: result.user.nickname,
          avatarUrl: result.user.avatarUrl
        }
        
        // 检查ID是否有精度问题并输出警告
        if (typeof userData.id === 'number' && 
            String(userData.id) !== String(Number(userData.id))) {
          console.warn('登录响应中的用户ID有精度问题:', userData.id, String(userData.id))
        }
        
        setUserInfo(userData)
      } else {
        // 如果API没有返回用户信息，则延迟后获取
        // 添加延迟确保token在后端生效
        console.log('延迟500ms后获取用户信息，确保token在后端生效')
        await new Promise(resolve => setTimeout(resolve, 500))
        
        try {
          await fetchUserInfo({ retry: false })
        } catch (error) {
          console.warn('登录后获取用户信息失败，但不影响登录结果', error)
          // 获取用户信息失败不影响登录结果
        }
      }
      
      return result
    } catch (error) {
      console.error('登录失败:', error)
      throw error
    }
  }
  
  // 获取用户信息
  const fetchUserInfo = async (options = { retry: true }) => {
    try {
      console.log('开始获取用户信息')
      const userInfoData = await getCurrentUser()
      console.log('获取用户信息成功:', userInfoData)
      setUserInfo(userInfoData)
      return userInfoData
    } catch (error) {
      console.error('获取用户信息失败:', error)
      
      // 如果不是401错误且允许重试，则尝试再次获取
      if (error.code !== 401 && options.retry && token.value) {
        console.log('尝试重新获取用户信息')
        // 延迟1秒后重试一次
        return new Promise((resolve, reject) => {
          setTimeout(async () => {
            try {
              const retryData = await getCurrentUser()
              setUserInfo(retryData)
              resolve(retryData)
            } catch (retryError) {
              console.error('重试获取用户信息失败:', retryError)
              reject(retryError)
            }
          }, 1000)
        })
      }
      
      throw error
    }
  }
  
  // 登出
  const logout = async () => {
    try {
      await logoutApi()
      clearUserInfo()
    } catch (error) {
      // 即使后端登出失败，也清除本地状态
      clearUserInfo()
      throw error
    }
  }
  
  return {
    token,
    userInfo,
    isLoggedIn,
    initFromStorage,
    setToken,
    setUserInfo,
    clearUserInfo,
    login,
    fetchUserInfo,
    logout
  }
})