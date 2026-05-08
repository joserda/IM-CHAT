<script setup>
import { ref, onMounted, computed } from 'vue'
import { useUserStore } from '@/pinia/user'
import { getFriendList } from '@/api/friendship'
import { getGroupMembers, addGroupMembers } from '@/api/group'

const userStore = useUserStore()
const groupId = ref('')
const isLoading = ref(true)
const submitLoading = ref(false)
const friendList = ref([])
const groupMembers = ref([])
const selectedFriends = ref([])

// 获取好友列表和群成员列表
const getData = async () => {
  try {
    isLoading.value = true
    
    // 获取群成员列表
    const members = await getGroupMembers(groupId.value)
    groupMembers.value = members || []
    
    // 获取好友列表
    const friends = await getFriendList()
    friendList.value = friends || []
    
    console.log('获取群成员列表成功', groupMembers.value)
    console.log('获取好友列表成功', friendList.value)
  } catch (error) {
    console.error('获取数据失败:', error)
    uni.showToast({
      title: '获取数据失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 计算可选择的好友列表(排除已经是群成员的好友)
const availableFriends = computed(() => {
  // 获取当前群成员的用户ID列表
  const memberIds = groupMembers.value.map(member => member.userId)
  
  // 过滤出不在群组中的好友
  return friendList.value.filter(friend => !memberIds.includes(friend.id))
})

// 选择/取消选择好友
const toggleFriendSelection = (friend) => {
  const index = selectedFriends.value.findIndex(f => f.id === friend.id)
  if (index > -1) {
    // 已选择，移除
    selectedFriends.value.splice(index, 1)
  } else {
    // 未选择，添加
    selectedFriends.value.push(friend)
  }
}

// 添加选中的成员到群组
const addMembers = async () => {
  if (selectedFriends.value.length === 0) {
    uni.showToast({
      title: '请至少选择一个好友',
      icon: 'none'
    })
    return
  }
  
  try {
    submitLoading.value = true
    
    // 获取选中好友的ID列表，并确保ID精度
    const memberIds = selectedFriends.value.map(friend => {
      // 使用JSON.stringify保留ID精度，然后移除引号得到精确的数字字符串
      return JSON.stringify(friend.id).replace(/^"|"$/g, '')
    })
    
    console.log('准备添加成员，成员ID:', memberIds)
    
    // 调用API添加成员
    await addGroupMembers(groupId.value, memberIds)
    
    uni.showToast({
      title: '添加成功',
      icon: 'success'
    })
    
    // 返回上一页
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    console.error('添加群成员失败:', error)
    uni.showToast({
      title: '添加失败，请稍后重试',
      icon: 'none'
    })
  } finally {
    submitLoading.value = false
  }
}

// 取消操作
const cancelAdd = () => {
  uni.navigateBack()
}

// 页面加载时获取数据
onMounted(() => {
  // 获取页面参数
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  const options = page.$page ? page.$page.options : page.options;
  
  groupId.value = options.id || '';
  console.log('添加群成员页面参数:', options);
  
  if (groupId.value) {
    getData()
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

// 定义页面生命周期钩子
defineExpose({
  onShow() {
    // 页面显示时刷新数据
    if (groupId.value) {
      getData()
    }
  }
})
</script>

<template>
  <view class="add-members-container">
    <!-- 头部 -->
    <view class="header page-header-safe-area">
      <view class="back-btn" @tap="cancelAdd">
        <text class="iconfont fa-icon">&#xf053;</text>
      </view>
      <view class="title">添加群成员</view>
      <button 
        class="create-btn" 
        :disabled="submitLoading || selectedFriends.length === 0" 
        @tap="addMembers"
      >
        {{ submitLoading ? '添加中...' : '添加' }}
      </button>
    </view>
    
    <!-- 已选择的好友数量 -->
    <view class="selected-count">
      已选择 {{ selectedFriends.length }} 人
    </view>
    
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading">
      <text>加载中...</text>
    </view>
    
    <!-- 好友列表为空 -->
    <view class="empty-container" v-else-if="availableFriends.length === 0">
      <text class="empty-text">没有可添加的好友</text>
      <button class="add-friend-btn" @tap="() => uni.navigateTo({url: '/pages/add-contact/add-contact'})">
        添加好友
      </button>
    </view>
    
    <!-- 好友列表 -->
    <scroll-view scroll-y class="friend-list" v-else>
      <view 
        class="friend-item"
        v-for="friend in availableFriends"
        :key="friend.id"
        @tap="toggleFriendSelection(friend)"
      >
        <view class="friend-info">
          <image 
            class="avatar" 
            :src="friend.avatarUrl || '/static/default-avatar.png'" 
            mode="aspectFill"
          />
          <text class="name">{{ friend.nickname || friend.username }}</text>
        </view>
        <view class="checkbox" :class="{ selected: selectedFriends.findIndex(f => f.id === friend.id) > -1 }">
          <text class="checkmark fa-icon" v-if="selectedFriends.findIndex(f => f.id === friend.id) > -1">&#xf00c;</text>
        </view>
      </view>
    </scroll-view>
    
    <!-- 底部安全区域填充 -->
    <view class="safe-area-bottom"></view>
  </view>
</template>

<style lang="scss" scoped>
.add-members-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  display: flex;
  flex-direction: column;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 30rpx;
  background-color: #fff;
  position: relative;
  z-index: 10;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  
  .back-btn {
    width: 60rpx;
    height: 60rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    
    .fa-icon {
      font-size: 40rpx;
      color: #333;
    }
  }
  
  .title {
    font-size: 32rpx;
    font-weight: 500;
    color: #333;
    flex: 1;
    text-align: center;
  }
  
  .create-btn {
    font-size: 30rpx;
    color: #a691ff;
    background: none;
    padding: 0;
    margin: 0;
    width: auto;
    height: auto;
    line-height: normal;
    
    &:disabled {
      color: #999;
    }
    
    &::after {
      border: none;
    }
  }
}

.selected-count {
  padding: 20rpx 30rpx;
  font-size: 28rpx;
  color: #666;
  background-color: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}

.loading-container,
.empty-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  flex: 1;
}

.empty-text {
  font-size: 30rpx;
  color: #999;
  margin-bottom: 30rpx;
}

.add-friend-btn {
  background-color: #a691ff;
  color: white;
  font-size: 28rpx;
  padding: 16rpx 40rpx;
  border-radius: 8rpx;
  border: none;
}

.friend-list {
  flex: 1;
  padding: 20rpx 30rpx;
}

.friend-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-bottom: 1px solid #f0f0f0;
  
  .friend-info {
    display: flex;
    align-items: center;
    
    .avatar {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      margin-right: 20rpx;
    }
    
    .name {
      font-size: 30rpx;
      color: #333;
    }
  }
  
  .checkbox {
    width: 44rpx;
    height: 44rpx;
    border-radius: 50%;
    border: 2rpx solid #ddd;
    display: flex;
    align-items: center;
    justify-content: center;
    
    &.selected {
      background-color: #a691ff;
      border-color: #a691ff;
    }
    
    .checkmark {
      color: white;
      font-size: 26rpx;
    }
  }
}

.context-menu {
  position: fixed;
  top: auto !important; /* 重要: 覆盖内联样式 */
  right: 20rpx;
  width: 240rpx;
  background-color: #fff;
  border-radius: 8rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.15);
  z-index: 999;
  transform-origin: top right;
  
  .menu-item {
    padding: 20rpx 30rpx;
    font-size: 28rpx;
    color: #333;
    display: flex;
    align-items: center;
    
    &:active {
      background-color: rgba(0, 0, 0, 0.05);
    }
    
    &.danger {
      color: #ff6b6b;
    }
    
    .fa-icon {
      margin-right: 10rpx;
      font-size: 30rpx;
    }
  }
}

.safe-area-bottom {
  height: env(safe-area-inset-bottom);
}

// 为右侧菜单添加动画
.menu-enter-active, .menu-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}
.menu-enter-from, .menu-leave-to {
  opacity: 0;
  transform: scale(0.8);
}
</style> 