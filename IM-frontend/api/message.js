import request from '@/utils/request'
import { getTokenFromStorage } from '@/utils/auth'
import { baseUrl } from '@/utils/request'

// 发送私聊消息
export const sendPrivateMessage = (receiverId, content, contentType) => {
  return request({
    url: '/messages/private',
    method: 'POST',
    data: {
      receiverId,
      content,
      contentType
    }
  })
}

// 发送私聊文件消息
export const sendPrivateFileMessage = (receiverId, file, fileName) => {
  // 检查文件对象是否为uni-app特殊文件对象
  if (file && file._isUniAppFile) {
    // 使用uni.uploadFile处理
    return new Promise((resolve, reject) => {
      const token = getTokenFromStorage()
      const authHeader = token
      
      uni.uploadFile({
        url: baseUrl + '/messages/private/file',
        filePath: file.path,
        name: 'file',
        formData: {
          receiverId: receiverId,
          fileName: fileName || file.name
        },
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
                reject(new Error(data.message || '文件上传失败'))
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
    // 使用标准FormData处理
    const formData = new FormData()
    formData.append('file', file)
    formData.append('receiverId', receiverId)
    if (fileName) {
      formData.append('fileName', fileName)
    }
    
    return request({
      url: '/messages/private/file',
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

// 获取私聊消息历史
export const getPrivateMessageHistory = (otherUserId, lastMessageId, limit = 20) => {
  let url = `/messages/private/history?otherUserId=${otherUserId}`
  
  if (lastMessageId) {
    url += `&lastMessageId=${lastMessageId}`
  }
  
  if (limit !== 20) {
    url += `&limit=${limit}`
  }
  
  return request({
    url,
    method: 'GET'
  })
}

// 发送群聊消息
export const sendGroupMessage = (groupId, content, contentType) => {
  return request({
    url: `/groups/${groupId}/messages`,
    method: 'POST',
    data: {
      content,
      contentType
    }
  })
}

// 发送群聊文件消息
export const sendGroupFileMessage = (groupId, file, fileName) => {
  // 检查文件对象是否为uni-app特殊文件对象
  if (file && file._isUniAppFile) {
    // 使用uni.uploadFile处理
    return new Promise((resolve, reject) => {
      const token = getTokenFromStorage()
      const authHeader = token
      
      uni.uploadFile({
        url: baseUrl + '/messages/group/file',
        filePath: file.path,
        name: 'file',
        formData: {
          groupId: groupId,
          fileName: fileName || file.name
        },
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
                reject(new Error(data.message || '文件上传失败'))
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
    // 使用标准FormData处理
    const formData = new FormData()
    formData.append('file', file)
    formData.append('groupId', groupId)
    if (fileName) {
      formData.append('fileName', fileName)
    }
    
    return request({
      url: '/messages/group/file',
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

// 获取群聊消息历史
export const getGroupMessageHistory = (groupId, lastMessageId, limit = 20) => {
  let url = `/groups/${groupId}/messages`
  
  const params = []
  if (lastMessageId) {
    params.push(`lastMessageId=${lastMessageId}`)
  }
  
  if (limit !== 20) {
    params.push(`limit=${limit}`)
  }
  
  if (params.length > 0) {
    url += `?${params.join('&')}`
  }
  
  return request({
    url,
    method: 'GET'
  })
}

// 获取会话列表
export const getConversations = () => {
  return request({
    url: '/conversations',
    method: 'GET'
  })
}

// 标记私聊消息为已读
export const markPrivateMessagesAsRead = (otherUserId) => {
  return request({
    url: `/messages/private/read?otherUserId=${otherUserId}`,
    method: 'POST',
    data: {}
  })
}

// 标记群聊消息为已读
export const markGroupMessagesAsRead = (groupId) => {
  return request({
    url: `/messages/group/read?groupId=${groupId}`,
    method: 'POST',
    data: {}
  })
}

// 获取与某用户的未读私聊消息数量
export const getUnreadPrivateMessageCount = (otherUserId) => {
  return request({
    url: `/messages/private/unread/count?otherUserId=${otherUserId}`,
    method: 'GET'
  })
}

// 获取群聊的未读消息数量
export const getUnreadGroupMessageCount = (groupId) => {
  return request({
    url: `/messages/group/unread/count?groupId=${groupId}`,
    method: 'GET'
  })
}

// 获取所有未读私聊消息数量
export const getAllUnreadPrivateMessageCounts = () => {
  return request({
    url: '/messages/private/unread/all',
    method: 'GET'
  })
}

// 获取所有未读群聊消息数量
export const getAllUnreadGroupMessageCounts = () => {
  return request({
    url: '/messages/group/unread/all',
    method: 'GET'
  })
}

// 获取总未读消息数量
export const getTotalUnreadMessageCount = () => {
  return request({
    url: '/messages/unread/total',
    method: 'GET'
  })
} 