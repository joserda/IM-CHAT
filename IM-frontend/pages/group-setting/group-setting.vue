<script setup>
import { ref, onMounted, computed } from 'vue'
import { useUserStore } from '@/pinia/user'
import { getGroupById, getGroupMembersWithRoles, quitGroup, updateGroup, addGroupMembers, removeGroupMember, deleteGroup, setGroupMemberRole, transferGroupOwnership } from '@/api/group'
import { getFriendList } from '@/api/friendship'
import ActionMenu from '@/components/ActionMenu.vue'

const userStore = useUserStore()
const groupId = ref('')
const isLoading = ref(true)
const isSubmitting = ref(false)
const groupInfo = ref(null)
const groupMembers = ref([])
const showMemberActionMenu = ref(false)
const currentMember = ref(null)
const memberActionMenuItems = ref([])
const menuTriggerRect = ref({})
const isOwner = computed(() => {
  const currentUserId = userStore.userInfo.id
  const member = groupMembers.value.find(m => m.id === currentUserId || m.userId === currentUserId)
  return member && member.role === 'owner'
})
const isAdmin = computed(() => {
  const currentUserId = userStore.userInfo.id
  const member = groupMembers.value.find(m => m.id === currentUserId || m.userId === currentUserId)
  return member && (member.role === 'admin' || member.role === 'owner')
})

// 获取群聊信息和成员列表
const getGroupInfo = async () => {
  try {
    isLoading.value = true
    
    // 获取群组信息
    const info = await getGroupById(groupId.value)
    groupInfo.value = info
    
    // 获取群组成员列表(带角色)
    const members = await getGroupMembersWithRoles(groupId.value)
    groupMembers.value = members || []
    
    console.log('获取群聊信息成功', groupInfo.value)
    console.log('获取群聊成员成功', groupMembers.value)
  } catch (error) {
    console.error('获取群聊信息失败:', error)
    uni.showToast({
      title: '获取群聊信息失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 设置/取消管理员
const handleToggleAdmin = async (member, isAdmin) => {
  try {
    isSubmitting.value = true
    
    // 确认对话框
    const actionText = isAdmin ? '设为管理员' : '取消管理员'
    
    uni.showModal({
      title: `确认${actionText}`,
      content: `确定要将"${member.nickname || member.username}"${actionText}吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            await setGroupMemberRole(groupId.value, member.userId || member.id, isAdmin)
            
            uni.showToast({
              title: `${actionText}成功`,
              icon: 'success'
            })
            
            // 刷新成员列表
            getGroupInfo()
          } catch (error) {
            console.error(`${actionText}失败:`, error)
            uni.showToast({
              title: `${actionText}失败: ${error.message || '未知错误'}`,
              icon: 'none'
            })
          } finally {
            isSubmitting.value = false
          }
        } else {
          isSubmitting.value = false
        }
      }
    })
  } catch (error) {
    console.error('操作失败:', error)
    uni.showToast({
      title: '操作失败',
      icon: 'none'
    })
    isSubmitting.value = false
  }
}

// 退出群聊
const handleQuitGroup = async () => {
  // 确认对话框
  uni.showModal({
    title: '确认退出',
    content: '确定要退出该群聊吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          isSubmitting.value = true
          await quitGroup(groupId.value)
          
          uni.showToast({
            title: '已退出群聊',
            icon: 'success'
          })
          
          // 返回上一页
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } catch (error) {
          console.error('退出群聊失败:', error)
          uni.showToast({
            title: '退出群聊失败',
            icon: 'none'
          })
        } finally {
          isSubmitting.value = false
        }
      }
    }
  })
}

// 解散群聊
const handleDeleteGroup = async () => {
  // 确认对话框
  uni.showModal({
    title: '确认解散',
    content: '确定要解散该群聊吗？此操作不可撤销',
    success: async (res) => {
      if (res.confirm) {
        try {
          isSubmitting.value = true
          await deleteGroup(groupId.value)
          
          uni.showToast({
            title: '已解散群聊',
            icon: 'success'
          })
          
          // 返回上一页
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } catch (error) {
          console.error('解散群聊失败:', error)
          uni.showToast({
            title: '解散群聊失败',
            icon: 'none'
          })
        } finally {
          isSubmitting.value = false
        }
      }
    }
  })
}

// 编辑群聊信息
const handleEditGroup = () => {
  uni.navigateTo({
    url: `/pages/group/edit-group?id=${groupId.value}`
  })
}

// 添加群成员
const handleAddMembers = () => {
  uni.navigateTo({
    url: `/pages/group/add-members?id=${groupId.value}`
  })
}

// 移除群成员
const handleRemoveMember = async (memberId) => {
  // 确认对话框
  uni.showModal({
    title: '确认移除',
    content: '确定要移除该成员吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          isSubmitting.value = true
          await removeGroupMember(groupId.value, memberId)
          
          uni.showToast({
            title: '已移除成员',
            icon: 'success'
          })
          
          // 刷新成员列表
          getGroupInfo()
        } catch (error) {
          console.error('移除群成员失败:', error)
          uni.showToast({
            title: '移除群成员失败',
            icon: 'none'
          })
        } finally {
          isSubmitting.value = false
        }
      }
    }
  })
}

// 转让群主
const handleTransferOwnership = async (member) => {
  try {
    isSubmitting.value = true
    
    // 确认对话框
    uni.showModal({
      title: '转让群主',
      content: `确定要将群主转让给"${member.nickname || member.username}"吗？转让后您将变成管理员`,
      success: async (res) => {
        if (res.confirm) {
          try {
            await transferGroupOwnership(groupId.value, member.userId || member.id)
            
            uni.showToast({
              title: '群主转让成功',
              icon: 'success'
            })
            
            // 刷新成员列表
            getGroupInfo()
          } catch (error) {
            console.error('群主转让失败:', error)
            uni.showToast({
              title: `转让失败: ${error.message || '未知错误'}`,
              icon: 'none'
            })
          } finally {
            isSubmitting.value = false
          }
        } else {
          isSubmitting.value = false
        }
      }
    })
  } catch (error) {
    console.error('转让操作失败:', error)
    uni.showToast({
      title: '操作失败',
      icon: 'none'
    })
    isSubmitting.value = false
  }
}

// 进入聊天页面
const navigateToChatroom = () => {
  uni.navigateTo({
    url: `/pages/chatroom/chatroom?targetId=${groupId.value}&targetName=${groupInfo.value.name}&avatar=${encodeURIComponent(groupInfo.value.avatarUrl || '/static/default-group.png')}&type=group`
  })
}

// 显示成员操作菜单
const showMemberActions = (member, event) => {
  currentMember.value = member
  memberActionMenuItems.value = []
  
  // 判断当前用户角色和权限
  const isCurrentUser = member.userId === userStore.userInfo.id
  
  if (!isCurrentUser) {
    if (isOwner.value) {
      // 群主可以设置转让群主
      memberActionMenuItems.value.push({ 
        id: 'transfer-owner', 
        text: '转让群主', 
        icon: '&#xf132;'
      })
      
      // 群主可以设置/取消管理员
      if (member.role !== 'owner') {
        memberActionMenuItems.value.push({ 
          id: 'toggle-admin', 
          text: member.role === 'admin' ? '取消管理员' : '设为管理员',
          icon: '&#xf0ae;'
        })
      }
    }
    
    // 群主或管理员可以移除成员(不能移除管理员或群主)
    if ((isOwner.value || (isAdmin.value && member.role !== 'admin' && member.role !== 'owner'))) {
      memberActionMenuItems.value.push({ 
        id: 'remove-member', 
        text: '移除成员',
        icon: '&#xf00d;'
      })
    }
  }
  
  // 如果有可用操作，显示菜单
  if (memberActionMenuItems.value.length > 0) {
    // 显示菜单
    showMemberActionMenu.value = true
  }
}

// 处理成员操作菜单选择
const handleMemberActionSelect = (item) => {
  if (!currentMember.value) return
  
  switch (item.id) {
    case 'transfer-owner':
      handleTransferOwnership(currentMember.value)
      break
    case 'toggle-admin':
      handleToggleAdmin(currentMember.value, currentMember.value.role !== 'admin')
      break
    case 'remove-member':
      handleRemoveMember(currentMember.value.userId || currentMember.value.id)
      break
  }
  
  // 关闭菜单
  showMemberActionMenu.value = false
}

// 页面加载时获取群聊信息
onMounted(() => {
  // 获取页面参数
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  const options = page.$page ? page.$page.options : page.options;
  
  groupId.value = options.id || '';
  console.log('群聊设置页面参数:', options);
  
  if (groupId.value) {
    getGroupInfo()
  } else {
    uni.showToast({
      title: '群组ID不存在',
      icon: 'none'
    })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  }
})

// 定义页面生命周期
defineExpose({
  onShow() {
    // 页面显示时刷新数据
    if (groupId.value) {
      getGroupInfo()
    }
  }
})
</script>

<template>
  <view class="group-setting-container">
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading">
      <text>加载中...</text>
    </view>
    
    <!-- 群聊信息 -->
    <view class="content" v-else>
      <!-- 群聊基本信息 -->
      <view class="group-card">
        <image 
          class="group-avatar" 
          :src="groupInfo?.avatarUrl || '/static/default-group.png'" 
          mode="aspectFill"
        />
        <view class="group-info">
          <text class="group-name">{{ groupInfo?.name }}</text>
          <text class="group-id">群ID: {{ groupInfo?.id }}</text>
          <text class="group-desc" v-if="groupInfo?.description">{{ groupInfo?.description }}</text>
        </view>
        <button class="chat-btn" @tap="navigateToChatroom">发消息</button>
      </view>
      
      <!-- 群聊成员 -->
      <view class="member-section">
        <view class="section-header">
          <text class="section-title">群成员 ({{ groupMembers.length }})</text>
          <button v-if="isAdmin" class="add-btn" @tap="handleAddMembers">添加</button>
        </view>
        
        <view class="member-list">
          <view 
            class="member-item" 
            v-for="member in groupMembers" 
            :key="member.id"
          >
            <view class="member-info">
              <image 
                class="avatar" 
                :src="member.avatarUrl || '/static/default-avatar.png'" 
                mode="aspectFill"
              />
              <view class="details">
                <text class="name">{{ member.nickname || member.username }}</text>
                <text class="role" v-if="member.role === 'owner'">群主</text>
                <text class="role" v-else-if="member.role === 'admin'">管理员</text>
                <text class="role" v-else>成员</text>
              </view>
            </view>
            <view class="member-actions">
              <!-- 成员操作按钮 -->
              <button
                v-if="(isOwner || (isAdmin && member.role !== 'admin' && member.role !== 'owner')) && member.userId !== userStore.userInfo.id"
                class="action-icon-btn"
                @tap="showMemberActions(member, $event)"
              >
                <text class="fa-icon">&#xf013;</text>
              </button>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 管理操作 -->
      <view class="action-section">
        <button 
          v-if="isOwner" 
          class="action-btn edit" 
          @tap="handleEditGroup"
        >
          编辑群聊信息
        </button>
        
        <button 
          v-if="!isOwner" 
          class="action-btn quit" 
          :disabled="isSubmitting"
          @tap="handleQuitGroup"
        >
          退出群聊
        </button>
        
        <button 
          v-if="isOwner" 
          class="action-btn delete" 
          :disabled="isSubmitting"
          @tap="handleDeleteGroup"
        >
          解散群聊
        </button>
      </view>
    </view>
  </view>
  
  <!-- 成员操作菜单 -->
  <action-menu
    :visible="showMemberActionMenu"
    :items="memberActionMenuItems"
    position="bottom"
    @select="handleMemberActionSelect"
    @close="showMemberActionMenu = false"
  ></action-menu>
</template>

<style>
.group-setting-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding: 20rpx;
  padding-top: calc(var(--status-bar-height) + 44px); /* 增加顶部安全区域 */
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400rpx;
}

.group-card {
  background-color: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  display: flex;
  align-items: center;
}

.group-avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 16rpx;
  margin-right: 20rpx;
}

.group-info {
  flex: 1;
}

.group-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
  display: block;
}

.group-id {
  font-size: 24rpx;
  color: #999;
  margin-bottom: 8rpx;
  display: block;
}

.group-desc {
  font-size: 26rpx;
  color: #666;
  display: block;
}

.chat-btn {
  height: 70rpx;
  line-height: 70rpx;
  padding: 0 30rpx;
  font-size: 26rpx;
  background-color: #a691ff;
  color: #fff;
  border-radius: 35rpx;
}

.member-section {
  background-color: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30rpx;
}

.section-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
}

.add-btn {
  font-size: 24rpx;
  padding: 6rpx 20rpx;
  background-color: #a691ff;
  color: #fff;
  border-radius: 20rpx;
  margin-right: 0;
  align-self: flex-end;
}

.member-list {
  display: flex;
  flex-direction: column;
}

.member-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 2rpx solid #f0f0f0;
}

.member-info {
  display: flex;
  align-items: center;
}

.avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 40rpx;
  margin-right: 20rpx;
}

.details {
  display: flex;
  flex-direction: column;
}

.name {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 6rpx;
}

.role {
  font-size: 22rpx;
  color: #a691ff;
  background-color: rgba(166, 145, 255, 0.1);
  padding: 2rpx 10rpx;
  border-radius: 10rpx;
  display: inline-block;
}

.member-actions {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.action-icon-btn {
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  border-radius: 6rpx;
  line-height: 1.5;
  min-height: 0;
  height: auto;
  width: auto;
  margin: 0 0 8rpx 0;
  background-color: transparent;
  border: none;
  color: #666;
}

.action-icon-btn .fa-icon {
  font-size: 36rpx;
  color: #666;
}

.action-icon-btn:active {
  opacity: 0.7;
}

.action-section {
  padding: 30rpx 0;
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.action-btn {
  height: 90rpx;
  line-height: 90rpx;
  border-radius: 45rpx;
  font-size: 30rpx;
  width: 100%;
}

.edit {
  background-color: #a691ff;
  color: #fff;
}

.quit {
  background-color: #f8f9fa;
  color: #ff6b6b;
  border: 1px solid #ff6b6b;
}

.delete {
  background-color: #ff6b6b;
  color: #fff;
}

.action-btn[disabled] {
  opacity: 0.6;
}
</style> 