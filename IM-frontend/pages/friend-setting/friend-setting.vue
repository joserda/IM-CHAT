<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/pinia/user'
import { getUserById } from '@/api/user'
import { updateFriendshipStatus, updateFriendNote } from '@/api/friendship'

const userStore = useUserStore()
const isLoading = ref(true)
const friend = ref({})

// 备注相关
const showEditNoteModal = ref(false)
const friendNote = ref('')

// 获取路由参数
const friendId = ref('')

// 获取好友详情
const getFriendDetail = async () => {
  try {
    isLoading.value = true
    
    // 使用原始ID，API函数内部已经处理精度问题
    const result = await getUserById(friendId.value)
    friend.value = result || {}
    
    // 如果有备注，初始化备注输入框
    if (friend.value.note) {
      friendNote.value = friend.value.note
    }
    
    console.log('获取好友详情成功', friend.value)
  } catch (error) {
    console.error('获取好友详情失败:', error)
    uni.showToast({
      title: '获取好友信息失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 开始聊天
const startChat = () => {
  // 使用JSON.stringify保留ID精度，然后移除引号得到精确的数字字符串
  const preciseId = JSON.stringify(friend.value.id).replace(/^"|"$/g, '')
  uni.navigateTo({
    url: `/pages/chatroom/chatroom?targetId=${preciseId}&targetName=${friend.value.nickname || friend.value.username}&avatar=${encodeURIComponent(friend.value.avatarUrl || '/static/default-avatar.png')}&type=private`
  })
}

// 删除好友
const deleteFriend = () => {
  uni.showModal({
    title: '删除好友',
    content: `确定删除好友"${friend.value.nickname || friend.value.username}"吗？`,
    success: async (res) => {
      if (res.confirm) {
        try {
          // 使用原始ID，API函数内部已经处理精度问题
          await updateFriendshipStatus(friend.value.id, 'deleted')
          
          uni.showToast({
            title: '删除成功',
            icon: 'success'
          })
          
          // 返回上一页
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } catch (error) {
          console.error('删除好友失败:', error)
          uni.showToast({
            title: '删除失败，请稍后重试',
            icon: 'none'
          })
        }
      }
    }
  })
}

// 屏蔽/取消屏蔽好友
const toggleBlock = async () => {
  try {
    const newStatus = friend.value.friendshipStatus === 'blocked' ? 'normal' : 'blocked'
    // 使用原始ID，API函数内部已经处理精度问题
    const result = await updateFriendshipStatus(friend.value.id, newStatus)
    
    // 更新本地状态
    friend.value.friendshipStatus = newStatus
    
    uni.showToast({
      title: newStatus === 'blocked' ? '已屏蔽该好友' : '已取消屏蔽',
      icon: 'success'
    })
    
    console.log('更新好友状态成功', result)
  } catch (error) {
    console.error('更新好友状态失败:', error)
    uni.showToast({
      title: '操作失败，请稍后重试',
      icon: 'none'
    })
  }
}

// 打开编辑备注模态框
const openEditNoteModal = () => {
  friendNote.value = friend.value.note || ''
  showEditNoteModal.value = true
}

// 关闭编辑备注模态框
const closeEditNoteModal = () => {
  showEditNoteModal.value = false
}

// 保存好友备注
const saveNote = async () => {
  try {
    // 使用原始ID，API函数内部已经处理精度问题
    await updateFriendNote(friend.value.id, friendNote.value)
    
    // 更新本地数据
    friend.value.note = friendNote.value
    
    uni.showToast({
      title: '备注已保存',
      icon: 'success'
    })
    
    closeEditNoteModal()
  } catch (error) {
    console.error('保存备注失败:', error)
    uni.showToast({
      title: '保存失败，请稍后重试',
      icon: 'none'
    })
  }
}

// 页面加载时获取好友详情
onMounted(() => {
  // 获取页面参数
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  const options = page.$page ? page.$page.options : page.options;
  
  friendId.value = options.id || '';
  console.log('好友设置页面参数:', options);
  
  if (friendId.value) {
    getFriendDetail()
  } else {
    isLoading.value = false
    uni.showToast({
      title: '好友ID不存在',
      icon: 'none'
    })
  }
})
</script>

<template>
  <view class="friend-setting-container">
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading">
      <text>加载中...</text>
    </view>
    
    <!-- 好友详情 -->
    <view class="friend-detail" v-else>
      <!-- 基本信息 -->
      <view class="user-info-card">
        <image 
          class="avatar" 
          :src="friend.avatarUrl || '/static/default-avatar.png'" 
          mode="aspectFill"
        />
        <view class="info">
          <view class="name-section">
            <text class="nickname">{{ friend.nickname || friend.username || '未设置昵称' }}</text>
            <view class="edit-note" @tap="openEditNoteModal">
              <text class="iconfont fa-icon">&#xf304;</text>
            </view>
          </view>
          <text class="note" v-if="friend.note">备注: {{ friend.note }}</text>
          <text class="username">账号: {{ friend.username || '未设置' }}</text>
        </view>
      </view>
      
      <!-- 个性签名 -->
      <view class="info-card">
        <text class="label">个性签名</text>
        <text class="content">{{ friend.signature || '这个人很懒，什么都没写~' }}</text>
      </view>
      
      <!-- 好友状态 -->
      <view class="info-card" v-if="friend.friendshipStatus">
        <text class="label">好友状态</text>
        <view class="status-badge" :class="friend.friendshipStatus">
          {{ 
            friend.friendshipStatus === 'normal' ? '正常' : 
            friend.friendshipStatus === 'blocked' ? '已屏蔽' : '未知'
          }}
        </view>
      </view>
      
      <!-- 操作按钮 -->
      <view class="action-card">
        <button class="action-btn primary" @tap="startChat">
          <text class="btn-icon fa-icon">&#xf075;</text>
          <text>发送消息</text>
        </button>
        
        <button class="action-btn" @tap="toggleBlock">
          <text class="btn-icon fa-icon">{{ friend.friendshipStatus === 'blocked' ? '&#xf09c;' : '&#xf023;' }}</text>
          <text>{{ friend.friendshipStatus === 'blocked' ? '取消屏蔽' : '屏蔽好友' }}</text>
        </button>
        
        <button class="action-btn danger" @tap="deleteFriend">
          <text class="btn-icon fa-icon">&#xf00d;</text>
          <text>删除好友</text>
        </button>
      </view>
    </view>
    
    <!-- 备注编辑模态框 -->
    <view class="modal-overlay" v-if="showEditNoteModal" @tap="closeEditNoteModal"></view>
    <view class="edit-modal" v-if="showEditNoteModal">
      <view class="modal-header">
        <text class="modal-title">设置备注</text>
        <text class="close-btn fa-icon" @tap="closeEditNoteModal">&#xf00d;</text>
      </view>
      <view class="modal-body">
        <input 
          class="note-input" 
          v-model="friendNote"
          placeholder="请输入好友备注" 
          maxlength="20"
        />
        <text class="input-tip">备注仅自己可见，最多20个字符</text>
      </view>
      <view class="modal-footer">
        <button class="cancel-btn" @tap="closeEditNoteModal">取消</button>
        <button class="confirm-btn" @tap="saveNote">保存</button>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.friend-setting-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding: 30rpx;
  padding-top: calc(var(--status-bar-height) + 30rpx); /* 增加顶部安全区域 */
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200rpx;
  
  text {
    font-size: 28rpx;
    color: #999;
  }
}

.user-info-card {
  display: flex;
  align-items: center;
  background-color: #fff;
  border-radius: 12rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  
  .avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 60rpx;
    margin-right: 30rpx;
  }
  
  .info {
    flex: 1;
    
    .name-section {
      display: flex;
      align-items: center;
      margin-bottom: 10rpx;
      
      .nickname {
        font-size: 36rpx;
        font-weight: bold;
        color: #333;
        margin-right: 10rpx;
      }
      
      .edit-note {
        width: 40rpx;
        height: 40rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 30rpx;
        color: #999;
      }
    }
    
    .note {
      font-size: 26rpx;
      color: #a691ff;
      margin-bottom: 6rpx;
      display: block;
    }
    
    .username {
      font-size: 26rpx;
      color: #999;
      display: block;
    }
  }
}

.info-card {
  background-color: #fff;
  border-radius: 12rpx;
  padding: 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  
  .label {
    font-size: 28rpx;
    color: #666;
    margin-bottom: 15rpx;
    display: block;
  }
  
  .content {
    font-size: 30rpx;
    color: #333;
    display: block;
    line-height: 1.5;
  }
  
  .status-badge {
    display: inline-block;
    padding: 6rpx 20rpx;
    border-radius: 30rpx;
    font-size: 24rpx;
    
    &.normal {
      background-color: #e8f5e9;
      color: #4caf50;
    }
    
    &.blocked {
      background-color: #ffebee;
      color: #f44336;
    }
  }
}

.action-card {
  background-color: #fff;
  border-radius: 12rpx;
  padding: 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  
  .action-btn {
    height: 90rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 30rpx;
    border-radius: 8rpx;
    color: #666;
    background-color: #f5f5f5;
    
    &.primary {
      background-color: #a691ff;
      color: #fff;
    }
    
    &.danger {
      background-color: #fff0f0;
      color: #ff4d4f;
    }
    
    .btn-icon {
      margin-right: 12rpx;
      font-size: 32rpx;
    }
  }
}

.modal-overlay {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 1000;
}

.edit-modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80%;
  background-color: #fff;
  border-radius: 12rpx;
  z-index: 1001;
  overflow: hidden;
  
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1px solid #f0f0f0;
    
    .modal-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
    }
    
    .close-btn {
      font-size: 40rpx;
      color: #999;
      line-height: 1;
    }
  }
  
  .modal-body {
    padding: 30rpx;
    
    .note-input {
      width: 100%;
      height: 80rpx;
      background-color: #f5f5f5;
      border-radius: 8rpx;
      padding: 0 20rpx;
      font-size: 28rpx;
      margin-bottom: 10rpx;
    }
    
    .input-tip {
      font-size: 24rpx;
      color: #999;
    }
  }
  
  .modal-footer {
    display: flex;
    border-top: 1px solid #f0f0f0;
    
    button {
      flex: 1;
      height: 90rpx;
      line-height: 90rpx;
      text-align: center;
      font-size: 30rpx;
    }
    
    .cancel-btn {
      color: #666;
      border-right: 1px solid #f0f0f0;
    }
    
    .confirm-btn {
      color: #a691ff;
    }
  }
}
</style> 