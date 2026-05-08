import { useUserStore } from '@/pinia/user'
import { formatPreciseId } from '@/utils/request'

/**
 * 安全地获取当前用户ID，确保精度不会丢失
 * @returns {string} 精确的用户ID字符串
 */
export const getCurrentUserId = () => {
  const userStore = useUserStore()
  
  if (!userStore.userInfo || !userStore.userInfo.id) {
    console.warn('获取用户ID失败：用户未登录或ID不存在')
    return null
  }
  
  // 确保返回的是精确的ID字符串
  return formatPreciseId(userStore.userInfo.id)
}

/**
 * 比较两个ID是否相等，避免精度问题导致的错误比较
 * @param {string|number} id1 第一个ID
 * @param {string|number} id2 第二个ID
 * @returns {boolean} 两个ID是否相等
 */
export const compareIds = (id1, id2) => {
  if (!id1 || !id2) return false
  
  // 转换为精确字符串后比较
  const preciseId1 = formatPreciseId(id1)
  const preciseId2 = formatPreciseId(id2)
  
  return preciseId1 === preciseId2
}

/**
 * 打印所有ID相关信息，用于调试
 */
export const debugUserId = () => {
  const userStore = useUserStore()
  
  if (!userStore.userInfo) {
    console.warn('调试用户ID：用户未登录')
    return
  }
  
  const originalId = userStore.userInfo._originalId || userStore.userInfo.id
  const currentId = userStore.userInfo.id
  
  console.group('用户ID调试信息')
  console.log('原始ID值:', originalId)
  console.log('原始ID类型:', typeof originalId)
  console.log('当前ID值:', currentId)
  console.log('当前ID类型:', typeof currentId)
  console.log('转换为数字:', Number(currentId))
  console.log('再转回字符串:', String(Number(currentId)))
  console.log('精度是否丢失:', String(Number(currentId)) !== currentId)
  console.groupEnd()
}

export default {
  getCurrentUserId,
  compareIds,
  debugUserId
} 