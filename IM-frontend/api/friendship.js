import request from '@/utils/request'

// 搜索用户
export const searchUsers = (keyword) => {
  return request({
    url: `/friendships/search?keyword=${encodeURIComponent(keyword)}`,
    method: 'GET'
  })
}

// 发送好友请求
export const sendFriendRequest = (targetUserId, message = '') => {
  // 使用JSON.stringify来处理ID，确保精度不丢失
  // 然后去掉首尾的引号得到纯数字字符串
  const preciseId = JSON.stringify(targetUserId).replace(/^"|"$/g, '')
  
  return request({
    url: '/friendships/request',
    method: 'POST',
    data: { 
      targetUserId: preciseId,
      message 
    }
  })
}

// 处理好友请求
export const handleFriendRequest = (requestId, action) => {
  // 使用JSON.stringify来处理ID，确保精度不丢失
  const preciseId = JSON.stringify(requestId).replace(/^"|"$/g, '')
  
  return request({
    url: '/friendships/handle',
    method: 'POST',
    data: { 
      requestId: preciseId, 
      action 
    }
  })
}

// 接受好友请求的快捷函数
export const acceptFriendRequest = (requestId) => {
  return handleFriendRequest(requestId, 'accept')
}

// 拒绝好友请求的快捷函数
export const rejectFriendRequest = (requestId) => {
  return handleFriendRequest(requestId, 'reject')
}

// 删除好友
export const deleteFriend = (friendId) => {
  // 使用JSON.stringify来处理ID，确保精度不丢失
  const preciseId = JSON.stringify(friendId).replace(/^"|"$/g, '')
  
  return request({
    url: '/friendships/delete',
    method: 'POST',
    data: { 
      friendId: preciseId
    }
  })
}

// 获取好友列表
export const getFriendList = () => {
  return request({
    url: '/friendships/list',
    method: 'GET'
  })
}

// 获取好友请求列表
export const getFriendRequests = () => {
  return request({
    url: '/friendships/requests',
    method: 'GET'
  })
}

// 更新好友关系状态
export const updateFriendshipStatus = (friendId, status) => {
  // 使用JSON.stringify来处理ID，确保精度不丢失
  const preciseId = JSON.stringify(friendId).replace(/^"|"$/g, '')
  
  return request({
    url: '/friendships/update-status',
    method: 'POST',
    data: { 
      friendId: preciseId, 
      status 
    }
  })
}

// 更新好友备注
export const updateFriendNote = (friendId, note) => {
  // 使用JSON.stringify来处理ID，确保精度不丢失
  const preciseId = JSON.stringify(friendId).replace(/^"|"$/g, '')
  
  return request({
    url: '/friendships/update-note',
    method: 'POST',
    data: { 
      friendId: preciseId, 
      note 
    }
  })
} 