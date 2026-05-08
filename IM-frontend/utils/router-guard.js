import { isAuthenticated } from './auth'

// 需要登录才能访问的页面列表
const PROTECTED_ROUTES = [
  'pages/me/me',
  'pages/me/edit-profile',
  'pages/message-list/message-list',
  'pages/contacts/contacts',
  'pages/moments/moments',
  // 其他需要登录的页面
]

/**
 * 检查页面是否需要登录
 * @param {string} pagePath - 页面路径
 * @returns {boolean} 是否需要登录
 */
const isProtectedRoute = (pagePath) => {
  return PROTECTED_ROUTES.some(route => pagePath.startsWith(route))
}

/**
 * 初始化路由守卫
 */
export const setupRouterGuard = () => {
  // 监听页面跳转
  const guardPages = ['navigateTo', 'redirectTo', 'reLaunch', 'switchTab']
  
  guardPages.forEach(method => {
    // 保存原始方法
    const originalMethod = uni[method]
    
    // 重写方法
    uni[method] = (options) => {
      const url = options.url
      const pagePath = url.split('?')[0]
      
      // 如果是需要登录的页面，但用户未登录
      if (isProtectedRoute(pagePath) && !isAuthenticated()) {
        console.log(`访问受保护页面 ${pagePath} 被拦截，用户未登录`)
        
        // 显示提示
        uni.showToast({
          title: '请先登录',
          icon: 'none'
        })
        
        // 对于switchTab方法的特殊处理，因为它不能跳转到非tabBar页面
        if (method === 'switchTab') {
          // 延迟执行，确保Toast能正常显示
          setTimeout(() => {
            uni.navigateTo({
              url: '/pages/login/login'
            })
          }, 1500)
          return
        }
        
        // 跳转到登录页
        originalMethod.call(uni, {
          ...options,
          url: '/pages/login/login'
        })
        
        return
      }
      
      // 正常跳转
      originalMethod.call(uni, options)
    }
  })
}

export default {
  setupRouterGuard,
  isProtectedRoute
} 