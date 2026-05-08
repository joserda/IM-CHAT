import request from '@/utils/request'

/**
 * 获取会话列表
 * @returns {Promise<Array>} 会话列表
 */
export function getConversations() {
  return request({
    url: '/conversations',
    method: 'get'
  })
}

/**
 * 删除会话
 * @param {string} type - 会话类型 ('private' 或 'group')
 * @param {string} targetId - 目标ID (用户ID或群组ID)
 * @returns {Promise<boolean>} 是否成功
 */
export function deleteConversation(type, targetId) {
  return request({
    url: `/conversations/${type}/${targetId}`,
    method: 'delete'
  })
}

/**
 * 标记会话为已读
 * @param {string} type - 会话类型 ('private' 或 'group')
 * @param {string} targetId - 目标ID (用户ID或群组ID)
 * @returns {Promise<boolean>} 是否成功
 */
export function markConversationAsRead(type, targetId) {
  return request({
    url: `/conversations/${type}/${targetId}/read`,
    method: 'put'
  })
}

/**
 * 创建或更新私聊会话
 * @param {string} otherUserId - 对方用户ID
 * @param {string} lastMessageId - 最后一条消息ID
 * @returns {Promise<boolean>} 是否成功
 */
export function updatePrivateConversation(otherUserId, lastMessageId) {
  return request({
    url: '/conversations/private',
    method: 'post',
    data: { otherUserId, lastMessageId }
  })
}

/**
 * 创建或更新群聊会话
 * @param {string} groupId - 群组ID
 * @param {string} lastMessageId - 最后一条消息ID
 * @returns {Promise<boolean>} 是否成功
 */
export function updateGroupConversation(groupId, lastMessageId) {
  return request({
    url: '/conversations/group',
    method: 'post',
    data: { groupId, lastMessageId }
  })
} 