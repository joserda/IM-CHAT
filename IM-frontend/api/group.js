import request from '@/utils/request'
import { formatPreciseId, baseUrl } from '@/utils/request'
import { AVATAR_CONFIG } from '@/config/file-config'
import { useUserStore } from '@/pinia/user'
import { useGroupStore } from '@/pinia/group'
import { getTokenFromStorage } from '@/utils/auth'

// 创建群组
export const createGroup = (name, description, memberIds) => {
  // 确保memberIds中的每个ID都保持精度
  const preciseIds = Array.isArray(memberIds) 
    ? memberIds.map(id => typeof id === 'string' ? id : formatPreciseId(id)) 
    : memberIds
    
  return request({
    url: '/groups',
    method: 'POST',
    data: { name, description, memberIds: preciseIds }
  })
}

// 获取用户加入的群组列表
export const getUserGroups = () => {
  return request({
    url: '/groups',
    method: 'GET'
  })
}

// 获取群组信息
export const getGroupById = (groupId) => {
  const preciseId = formatPreciseId(groupId)
  return request({
    url: `/groups/${preciseId}`,
    method: 'GET'
  })
}

// 获取群组成员列表
export const getGroupMembers = (groupId) => {
  const preciseId = formatPreciseId(groupId)
  return request({
    url: `/groups/${preciseId}/members`,
    method: 'GET'
  })
}

// 获取带角色的群组成员列表
export const getGroupMembersWithRoles = (groupId) => {
  const preciseId = formatPreciseId(groupId)
  return request({
    url: `/groups/${preciseId}/members/roles`,
    method: 'GET'
  })
}

// 退出群组
export const quitGroup = (groupId) => {
  const preciseId = formatPreciseId(groupId)
  return request({
    url: `/groups/${preciseId}/quit`,
    method: 'POST'
  })
}

// 更新群组信息
export const updateGroup = (groupId, data) => {
  const preciseId = formatPreciseId(groupId)
  return request({
    url: `/groups/${preciseId}`,
    method: 'PUT',
    data
  })
}

// 添加群成员
export const addGroupMembers = (groupId, memberIds) => {
  // 确保memberIds是数组
  const preciseIds = Array.isArray(memberIds) 
    ? memberIds.map(id => typeof id === 'string' ? id : formatPreciseId(id)) 
    : []
  
  const preciseGroupId = formatPreciseId(groupId)
    
  return request({
    url: `/groups/${preciseGroupId}/members`,
    method: 'POST',
    data: { memberIds: preciseIds }
  })
}

// 移除群成员
export const removeGroupMember = (groupId, memberId) => {
  const preciseGroupId = formatPreciseId(groupId)
  const preciseMemberId = formatPreciseId(memberId)
  
  return request({
    url: `/groups/${preciseGroupId}/members/${preciseMemberId}`,
    method: 'DELETE'
  })
}

// 设置/取消管理员
export const setGroupMemberRole = (groupId, memberId, isAdmin) => {
  const preciseGroupId = formatPreciseId(groupId)
  const preciseMemberId = formatPreciseId(memberId)
  
  return request({
    url: `/groups/${preciseGroupId}/members/${preciseMemberId}/role`,
    method: 'PUT',
    data: { isAdmin }
  })
}

// 转让群主
export const transferGroupOwnership = (groupId, newOwnerId) => {
  const preciseGroupId = formatPreciseId(groupId)
  const preciseNewOwnerId = formatPreciseId(newOwnerId)
  
  return request({
    url: `/groups/${preciseGroupId}/transfer-ownership/${preciseNewOwnerId}`,
    method: 'POST'
  })
}

// 解散群组
export const deleteGroup = (groupId) => {
  const preciseId = formatPreciseId(groupId)
  
  return request({
    url: `/groups/${preciseId}`,
    method: 'DELETE'
  })
}

// 更新群组头像
export const updateGroupAvatar = (groupId, file) => {
  // 检查是否为APP环境特殊文件对象
  if (file && file._isUniAppFile) {
    return new Promise((resolve, reject) => {
      const token = getTokenFromStorage()
      const authHeader = token
      
      uni.uploadFile({
        url: baseUrl + `/groups/${groupId}/avatar`,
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
                reject(new Error(data.message || '群头像上传失败'))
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
      url: `/groups/${groupId}/avatar`,
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

// 根据ID搜索可加入的群组
export const searchGroupById = (groupId) => {
  const preciseId = formatPreciseId(groupId)
  return request({
    url: `/groups/search/${preciseId}`,
    method: 'GET'
  })
}

// 搜索可加入的公开群组
export const searchPublicGroups = (keyword, limit = 10) => {
  if (!keyword || keyword.trim() === '') {
    return Promise.reject(new Error('搜索关键词不能为空'));
  }
  
  // 构建URL查询参数
  const encodedKeyword = encodeURIComponent(keyword.trim());
  
  return request({
    url: `/groups/search?keyword=${encodedKeyword}&limit=${limit}`,
    method: 'GET'
  });
} 