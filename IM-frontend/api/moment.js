import request from '@/utils/request'

// 发布动态
export const publishMoment = (content, imageUrls, visibility = 'friends') => {
  return request({
    url: '/moments',
    method: 'POST',
    data: { content, imageUrls, visibility }
  })
}

// 上传动态图片
export const uploadMomentImages = (files) => {
  // 创建FormData对象
  const formData = new FormData()
  
  // 添加文件，支持多文件上传
  files.forEach(file => {
    formData.append('files', file)
  })
  
  return request({
    url: '/moments/upload/images',
    method: 'POST',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    // 设置timeout更长，允许大文件上传
    timeout: 60000,
    // 添加一个标记，指示这是上传请求
    isUpload: true
  })
}

// 获取动态列表
export const getMomentList = (lastMomentId, limit = 10, onlyMine = false, visibilityType = null) => {
  let url = '/moments'
  const params = []
  
  if (lastMomentId) {
    params.push(`lastMomentId=${lastMomentId}`)
  }
  if (limit !== 10) {
    params.push(`limit=${limit}`)
  }
  if (onlyMine) {
    params.push('onlyMine=true')
  }
  if (visibilityType) {
    params.push(`visibilityType=${visibilityType}`)
  }
  
  if (params.length > 0) {
    url += `?${params.join('&')}`
  }
  
  return request({
    url,
    method: 'GET'
  })
}

// 点赞/取消点赞动态
export const toggleLikeMoment = (momentId) => {
  if (!momentId) {
    console.error('toggleLikeMoment: momentId不能为空')
    return Promise.reject(new Error('动态ID不能为空'))
  }
  
  console.log('调用toggleLikeMoment API, momentId:', momentId)
  return request({
    url: `/moments/${momentId}/like`,
    method: 'POST'
  }).then(result => {
    console.log('toggleLikeMoment API返回结果:', result)
    return result
  }).catch(error => {
    console.error('toggleLikeMoment API错误:', error)
    throw error
  })
}

// 评论动态
export const commentMoment = (momentId, content) => {
  if (!momentId) {
    console.error('commentMoment: momentId不能为空')
    return Promise.reject(new Error('动态ID不能为空'))
  }
  
  if (!content || !content.trim()) {
    console.error('commentMoment: 评论内容不能为空')
    return Promise.reject(new Error('评论内容不能为空'))
  }
  
  console.log('调用commentMoment API, momentId:', momentId, 'content:', content)
  return request({
    url: `/moments/${momentId}/comment`,
    method: 'POST',
    data: { content }
  }).then(result => {
    console.log('commentMoment API返回结果:', result)
    return result
  }).catch(error => {
    console.error('commentMoment API错误:', error)
    throw error
  })
}

// 获取动态详情
export const getMomentDetail = (momentId) => {
  if (!momentId) {
    console.error('getMomentDetail: momentId不能为空')
    return Promise.reject(new Error('动态ID不能为空'))
  }
  
  console.log('调用getMomentDetail API, momentId:', momentId)
  return request({
    url: `/moments/${momentId}`,
    method: 'GET'
  }).then(result => {
    console.log('getMomentDetail API返回结果:', result)
    return result
  }).catch(error => {
    console.error('getMomentDetail API错误:', error)
    throw error
  })
}

// 获取动态点赞列表
export const getMomentLikes = (momentId) => {
  if (!momentId) {
    console.error('getMomentLikes: momentId不能为空')
    return Promise.reject(new Error('动态ID不能为空'))
  }
  
  console.log('调用getMomentLikes API, momentId:', momentId)
  return request({
    url: `/moments/${momentId}/likes`,
    method: 'GET'
  }).then(result => {
    console.log('getMomentLikes API返回结果:', result)
    return result || [] // 确保始终返回数组
  }).catch(error => {
    console.error('getMomentLikes API错误:', error)
    throw error
  })
}

// 获取动态评论列表
export const getMomentComments = (momentId) => {
  if (!momentId) {
    console.error('getMomentComments: momentId不能为空')
    return Promise.reject(new Error('动态ID不能为空'))
  }
  
  console.log('调用getMomentComments API, momentId:', momentId)
  return request({
    url: `/moments/${momentId}/comments`,
    method: 'GET'
  }).then(result => {
    console.log('getMomentComments API返回结果:', result)
    return result || [] // 确保始终返回数组
  }).catch(error => {
    console.error('getMomentComments API错误:', error)
    throw error
  })
}

// 删除动态
export const deleteMoment = (momentId) => {
  return request({
    url: `/moments/${momentId}`,
    method: 'DELETE'
  })
}

// 删除评论
export const deleteComment = (commentId) => {
  if (!commentId) {
    console.error('deleteComment: commentId不能为空')
    return Promise.reject(new Error('评论ID不能为空'))
  }
  
  console.log('调用deleteComment API, commentId:', commentId)
  return request({
    url: `/moments/comments/${commentId}`,
    method: 'DELETE'
  }).then(result => {
    console.log('deleteComment API返回结果:', result)
    return result
  }).catch(error => {
    console.error('deleteComment API错误:', error)
    throw error
  })
} 