/**
 * 检查用户是否已登录
 * @returns {boolean} 登录状态
 */
export const isAuthenticated = () => {
  return !!getTokenFromStorage()
}

/**
 * 确保用户已登录，如果未登录则重定向到登录页
 * @param {Object} options - 配置选项
 * @param {boolean} options.showToast - 是否显示提示消息
 * @param {boolean} options.redirect - 是否重定向到登录页
 * @returns {boolean} 登录状态
 */
export const ensureAuthenticated = (options = { showToast: true, redirect: true }) => {
  const authenticated = isAuthenticated()
  
  if (!authenticated && options.showToast) {
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
  }
  
  if (!authenticated && options.redirect) {
    uni.navigateTo({
      url: '/pages/login/login'
    })
  }
  
  return authenticated
}

/**
 * 从存储中获取 token
 * @returns {string|null} Token 或 null
 */
export const getTokenFromStorage = () => {
  const token = uni.getStorageSync('token') || null
  // 返回原始token，不做特殊处理
  return token
}

/**
 * 保存 token 到存储
 * @param {string} token - 要保存的token
 */
export const saveTokenToStorage = (token) => {
  if (token && typeof token === 'string') {
    // 存储纯token（不带Bearer前缀），与后端约定的格式一致
    let tokenValue = token.trim()
    if (tokenValue.startsWith('Bearer ')) {
      tokenValue = tokenValue.substring(7).trim()
    }
    
    uni.setStorageSync('token', tokenValue)
  } else {
    console.warn('尝试保存无效的token:', token)
  }
}

/**
 * 从存储中清除 token
 */
export const clearTokenFromStorage = () => {
  uni.removeStorageSync('token')
}

export default {
  isAuthenticated,
  ensureAuthenticated,
  getTokenFromStorage,
  saveTokenToStorage,
  clearTokenFromStorage
} 