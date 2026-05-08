<script setup>
import { ref, reactive } from 'vue'
import { useUserStore } from '@/pinia/user'
import { searchUsers, sendFriendRequest } from '@/api/friendship'

const userStore = useUserStore()
const isLoading = ref(false)
const keyword = ref('')
const searchResults = ref([])
const showNoResults = ref(false)

// 发送好友请求相关
const selectedUser = ref(null)
const showRequestModal = ref(false)
const requestMessage = ref('')

// 搜索用户
const handleSearch = async () => {
  if (!keyword.value.trim()) {
    uni.showToast({
      title: '请输入搜索关键词',
      icon: 'none'
    })
    return
  }
  
  try {
    isLoading.value = true
    showNoResults.value = false
    const result = await searchUsers(keyword.value)
    searchResults.value = result || []
    showNoResults.value = searchResults.value.length === 0
    
    console.log('搜索结果', searchResults.value)
  } catch (error) {
    console.error('搜索用户失败:', error)
    uni.showToast({
      title: '搜索失败，请稍后重试',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 打开发送请求模态框
const openRequestModal = (user) => {
  selectedUser.value = user
  requestMessage.value = `你好，我是${userStore.nickname || userStore.username}，请求添加您为好友。`
  showRequestModal.value = true
}

// 关闭模态框
const closeRequestModal = () => {
  showRequestModal.value = false
  selectedUser.value = null
  requestMessage.value = ''
}

// 发送好友请求
const sendRequest = async () => {
  if (!selectedUser.value) return
  
  try {
    console.log('发送好友请求给:', selectedUser.value.id, '类型:', typeof selectedUser.value.id)
    
    // 使用原始ID，API函数内部已经处理精度问题
    const result = await sendFriendRequest(selectedUser.value.id, requestMessage.value)
    
    uni.showToast({
      title: '好友请求已发送',
      icon: 'success'
    })
    
    // 更新按钮状态
    const index = searchResults.value.findIndex(user => 
      // 使用JSON.stringify比较ID，避免精度问题导致的不匹配
      JSON.stringify(user.id) === JSON.stringify(selectedUser.value.id)
    )
    if (index !== -1) {
      searchResults.value[index].requestSent = true
    }
    
    // 关闭模态框
    closeRequestModal()
    
    console.log('发送好友请求成功', result)
  } catch (error) {
    console.error('发送好友请求失败:', error)
    
    // 处理不同错误
    if (error.code === 409) {
      uni.showToast({
        title: '已经是好友或请求已发送',
        icon: 'none'
      })
      closeRequestModal()
    } else {
      uni.showToast({
        title: '请求发送失败，请稍后重试',
        icon: 'none'
      })
    }
  }
}
</script>

<template>
  <view class="add-contact-container">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="title">添加好友</text>
    </view>
    
    <!-- 搜索栏 -->
    <view class="search-bar">
      <input 
        class="search-input" 
        v-model="keyword"
        type="text" 
        placeholder="输入邮箱/用户名搜索" 
        @confirm="handleSearch"
      />
      <button class="search-btn" @tap="handleSearch" :disabled="isLoading">
        {{ isLoading ? '搜索中...' : '搜索' }}
      </button>
    </view>
    
    <!-- 搜索结果列表 -->
    <view class="search-results" v-if="searchResults.length > 0">
      <view 
        class="user-item" 
        v-for="(user, index) in searchResults" 
        :key="index"
      >
        <image 
          class="avatar" 
          :src="user.avatarUrl || '/static/default-avatar.png'" 
          mode="aspectFill"
        />
        <view class="user-info">
          <text class="nickname">{{ user.nickname || user.username || '未设置昵称' }}</text>
          <text class="username" v-if="user.username">@{{ user.username }}</text>
          <text class="signature">{{ user.signature || '暂无签名' }}</text>
        </view>
        <button 
          class="add-btn" 
          :class="{ 'sent': user.isFriend || user.requestSent }"
          :disabled="user.isFriend || user.requestSent"
          @tap="() => user.isFriend || user.requestSent ? null : openRequestModal(user)"
        >
          {{ user.isFriend ? '已是好友' : (user.requestSent ? '已发送' : '添加') }}
        </button>
      </view>
    </view>
    
    <!-- 无搜索结果 -->
    <view class="no-results" v-else-if="showNoResults">
      <image class="empty-icon" src="/static/icons/empty-search.png" mode="aspectFit"></image>
      <text>未找到相关用户</text>
    </view>
    
    <!-- 搜索提示 -->
    <view class="search-tip" v-else>
      <image class="tip-icon" src="/static/icons/search-tip.png" mode="aspectFit"></image>
      <text>请输入用户邮箱或用户名搜索</text>
      <text class="sub-tip">添加好友后可以开始聊天</text>
    </view>
    
    <!-- 好友请求模态框 -->
    <view class="modal-overlay" v-if="showRequestModal" @tap="closeRequestModal"></view>
    <view class="request-modal" v-if="showRequestModal">
      <view class="modal-header">
        <text class="modal-title">发送好友请求</text>
        <text class="close-btn" @tap="closeRequestModal">×</text>
      </view>
      <view class="modal-body">
        <view class="user-preview">
          <image 
            class="preview-avatar" 
            :src="selectedUser?.avatarUrl || '/static/default-avatar.png'" 
            mode="aspectFill"
          />
          <text class="preview-name">{{ selectedUser?.nickname || selectedUser?.username || '未设置昵称' }}</text>
        </view>
        <view class="message-hint">
          <text>发送验证消息，让对方了解你的身份</text>
        </view>
        <textarea 
          class="message-input"
          v-model="requestMessage"
          placeholder="请输入验证消息"
          maxlength="50"
        ></textarea>
        <text class="char-count" :class="{ 'limit-reached': requestMessage.length >= 50 }">{{ requestMessage.length }}/50</text>
      </view>
      <view class="modal-footer">
        <button class="cancel-btn" @tap="closeRequestModal">取消</button>
        <button class="confirm-btn" @tap="sendRequest">发送</button>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.add-contact-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding: 30rpx;
  padding-top: calc(var(--status-bar-height) + 30rpx); /* 增加顶部安全区域 */
}

.page-header {
  margin-bottom: 30rpx;
  
  .title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
  }
}

.search-bar {
  display: flex;
  background-color: #fff;
  padding: 20rpx;
  border-radius: 12rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  margin-bottom: 30rpx;
  
  .search-input {
    flex: 1;
    height: 80rpx;
    font-size: 28rpx;
    padding: 0 20rpx;
    background-color: #f5f5f5;
    border-radius: 8rpx;
    margin-right: 20rpx;
  }
  
  .search-btn {
    width: 160rpx;
    height: 80rpx;
    line-height: 80rpx;
    font-size: 28rpx;
    background-color: #a691ff;
    color: #fff;
    border-radius: 8rpx;
    
    &:disabled {
      background-color: #ccc;
    }
  }
}

.search-results {
  background-color: #fff;
  border-radius: 12rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.user-item {
  display: flex;
  align-items: center;
  padding: 30rpx 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
  }
  
  .avatar {
    width: 96rpx;
    height: 96rpx;
    border-radius: 48rpx;
    margin-right: 20rpx;
  }
  
  .user-info {
    flex: 1;
    
    .nickname {
      font-size: 32rpx;
      color: #333;
      font-weight: 500;
      margin-bottom: 4rpx;
      display: block;
    }
    
    .username {
      font-size: 24rpx;
      color: #666;
      margin-bottom: 4rpx;
      display: block;
    }
    
    .signature {
      font-size: 24rpx;
      color: #999;
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 400rpx;
    }
  }
  
  .add-btn {
    min-width: 120rpx;
    height: 60rpx;
    line-height: 60rpx;
    font-size: 24rpx;
    background-color: #a691ff;
    color: #fff;
    border-radius: 30rpx;
    padding: 0 24rpx;
    
    &.sent {
      background-color: #f0f0f0;
      color: #999;
    }
  }
}

.no-results, .search-tip {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
  color: #999;
  font-size: 28rpx;
}

.empty-icon, .tip-icon {
  width: 160rpx;
  height: 160rpx;
  margin-bottom: 20rpx;
}

.sub-tip {
  font-size: 24rpx;
  color: #bbb;
  margin-top: 10rpx;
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

.request-modal {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #fff;
  border-radius: 24rpx 24rpx 0 0;
  z-index: 1001;
  padding: 30rpx;
  
  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 30rpx;
    
    .modal-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
    }
    
    .close-btn {
      font-size: 48rpx;
      color: #999;
      line-height: 1;
    }
  }
  
  .modal-body {
    .user-preview {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: 30rpx;
      
      .preview-avatar {
        width: 120rpx;
        height: 120rpx;
        border-radius: 60rpx;
        margin-bottom: 15rpx;
      }
      
      .preview-name {
        font-size: 30rpx;
        color: #333;
        font-weight: 500;
      }
    }
    
    .message-hint {
      font-size: 24rpx;
      color: #666;
      margin-bottom: 10rpx;
    }
    
    .message-input {
      width: 100%;
      height: 160rpx;
      background-color: #f5f5f5;
      border-radius: 8rpx;
      padding: 20rpx;
      font-size: 28rpx;
      box-sizing: border-box;
    }
    
    .char-count {
      text-align: right;
      font-size: 24rpx;
      color: #999;
      padding: 10rpx 0;
      
      &.limit-reached {
        color: #f56c6c;
        font-weight: bold;
      }
    }
  }
  
  .modal-footer {
    display: flex;
    justify-content: flex-end;
    padding-top: 20rpx;
    
    button {
      height: 80rpx;
      line-height: 80rpx;
      padding: 0 40rpx;
      font-size: 28rpx;
      margin-left: 20rpx;
      border-radius: 8rpx;
    }
    
    .cancel-btn {
      background-color: #f5f5f5;
      color: #666;
    }
    
    .confirm-btn {
      background-color: #a691ff;
      color: #fff;
    }
  }
}
</style> 