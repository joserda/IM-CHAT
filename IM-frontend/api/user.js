import request from '@/utils/request'
import { getTokenFromStorage } from '@/utils/auth'
import { baseUrl } from '@/utils/request'
import { useUserStore } from '@/pinia/user'
import { AVATAR_CONFIG } from '@/config/file-config'

// 登录
export const login = (loginData) => {
  // 确保按照后端期望的格式发送数据
  const { email, password } = loginData
  return request({
    url: '/auth/login',
    method: 'POST',
    data: { 
      loginIdentifier: email, // 将email作为loginIdentifier字符串
      password 
    }
  })
}

// 注册
export const register = (username, password, email, nickname) => {
  return request({
    url: '/auth/register',
    method: 'POST',
    data: { username, password, email, nickname }
  })
}

// 获取当前用户信息
export const getCurrentUser = () => {
  return request({
    url: '/users/current',
    method: 'GET'
  })
}

// 更新用户资料
export const updateUserProfile = (profile) => {
  return request({
    url: '/users/profile',
    method: 'PUT',
    data: profile
  })
}

// 更新用户头像
export const updateAvatar = (file) => {
  // 检查是否为APP环境特殊文件对象
  if (file && file._isUniAppFile) {
    return new Promise((resolve, reject) => {
      const token = getTokenFromStorage()
      const authHeader = token
      
      uni.uploadFile({
        url: baseUrl + '/users/avatar',
        filePath: file.path,
        name: 'file',
        header: {
          'Authorization': authHeader
        },
        success: (res) => {
          if (res.statusCode === 200) {
            try {
              const data = JSON.parse(res.data)
              if (data.code === 200 && data.data) {
                resolve(data.data)
              } else {
                reject(new Error(data.message || '头像上传失败'))
              }
            } catch (error) {
              reject(new Error('解析响应失败'))
            }
          } else {
            reject(new Error(`上传失败，状态码: ${res.statusCode}`))
          }
        },
        fail: (err) => {
          reject(err)
        }
      })
    })
  } else {
    // 标准Web环境下使用FormData
    const formData = new FormData()
    formData.append('file', file)
    
    return request({
      url: '/avatar/user',
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

// 更新用户密码
export const updatePassword = (oldPassword, newPassword) => {
  return request({
    url: '/users/password',
    method: 'PUT',
    data: { oldPassword, newPassword }
  })
}

// 查询用户
export const searchUsers = (query) => {
  return request({
    url: `/users/search?q=${encodeURIComponent(query)}`,
    method: 'GET'
  })
}

// 获取用户详情
export const getUserProfile = (userId) => {
  return request({
    url: `/users/${userId}`,
    method: 'GET'
  })
}

// 邮箱验证码登录
export const loginWithCode = (email, code) => {
  return request({
    url: `/auth/login-with-code?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`,
    method: 'POST'
  })
}

// 获取邮箱验证码
export const requestEmailCode = (email) => {
  return request({
    url: '/auth/request-email-code?email=' + email,
    method: 'POST'
  })
}

// 验证邮箱验证码
export const verifyEmailCode = (email, code) => {
  return request({
    url: `/auth/verify-code?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`,
    method: 'POST'
  })
}

// 重置密码
export const resetPassword = (email, code, newPassword) => {
  console.log(`发送重置密码请求: email=${email}, code=已提供, newPassword长度=${newPassword?.length || 0}`)
  return request({
    url: '/auth/reset-password',
    method: 'POST',
    data: { email, code, newPassword }
  }).catch(error => {
    console.error('重置密码API错误:', error)
    throw error // 继续抛出错误以便上层组件处理
  })
}

// 用户登出
export const logout = () => {
  return request({
    url: '/auth/logout',
    method: 'POST'
  })
}

// 根据ID获取用户信息
export const getUserById = (userId) => {
  // 使用JSON.stringify来处理ID，确保精度不丢失
  // 然后去掉首尾的引号得到纯数字字符串
  const preciseId = JSON.stringify(userId).replace(/^"|"$/g, '')
  
  return request({
    url: `/users/${preciseId}`,
    method: 'GET'
  })
}

// 更新用户信息
export const updateUserInfo = (userInfo) => {
  return request({
    url: '/users/update',
    method: 'PUT',
    data: userInfo
  })
}