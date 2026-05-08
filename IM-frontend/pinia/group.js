import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getUserGroups, getGroupById } from '@/api/group'
import { formatPreciseId } from '@/utils/request'

export const useGroupStore = defineStore('group', () => {
  // 状态
  const groups = ref([])
  const currentGroup = ref(null)
  const groupMembers = ref([])
  const loadingGroups = ref(false)
  
  // 加载用户的群组列表
  const fetchUserGroups = async () => {
    try {
      loadingGroups.value = true
      const groupList = await getUserGroups()
      
      // 处理群组ID精度问题
      if (Array.isArray(groupList)) {
        groups.value = groupList.map(group => {
          if (group && group.id) {
            return {
              ...group,
              id: formatPreciseId(group.id)
            }
          }
          return group
        })
      } else {
        groups.value = []
      }
      
      return groups.value
    } catch (error) {
      console.error('获取群组列表失败:', error)
      throw error
    } finally {
      loadingGroups.value = false
    }
  }
  
  // 根据ID获取群组详情
  const fetchGroupById = async (groupId) => {
    const preciseId = formatPreciseId(groupId)
    try {
      const groupInfo = await getGroupById(preciseId)
      
      // 处理群组ID精度问题
      if (groupInfo && groupInfo.id) {
        const processedGroup = {
          ...groupInfo,
          id: formatPreciseId(groupInfo.id)
        }
        
        // 设置为当前选中的群组
        currentGroup.value = processedGroup
        return processedGroup
      }
      
      return null
    } catch (error) {
      console.error(`获取群组(ID=${preciseId})详情失败:`, error)
      throw error
    }
  }
  
  // 更新群组头像
  const updateGroupAvatar = (groupId, avatarUrl) => {
    const preciseId = formatPreciseId(groupId)
    
    // 更新groups中的群组头像
    const index = groups.value.findIndex(g => formatPreciseId(g.id) === preciseId)
    if (index !== -1) {
      groups.value[index].avatarUrl = avatarUrl
    }
    
    // 如果是当前群组，也更新当前群组的头像
    if (currentGroup.value && formatPreciseId(currentGroup.value.id) === preciseId) {
      currentGroup.value.avatarUrl = avatarUrl
    }
  }
  
  // 清除当前选中的群组
  const clearCurrentGroup = () => {
    currentGroup.value = null
    groupMembers.value = []
  }
  
  // 重置状态
  const reset = () => {
    groups.value = []
    currentGroup.value = null
    groupMembers.value = []
    loadingGroups.value = false
  }
  
  return {
    groups,
    currentGroup,
    groupMembers,
    loadingGroups,
    fetchUserGroups,
    fetchGroupById,
    updateGroupAvatar,
    clearCurrentGroup,
    reset
  }
}) 