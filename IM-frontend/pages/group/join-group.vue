<template>
  <view class="join-group-container">
    <!-- 头部 -->
    <view class="header">
      <view class="back-btn" @tap="goBack">
        <text class="iconfont fa-icon">&#xf053;</text>
      </view>
      <view class="title">加入群聊</view>
    </view>
    
    <!-- 搜索表单 -->
    <view class="form-container">
      <view class="search-tabs">
        <view 
          class="tab-item" 
          :class="{ 'active': activeTab === 'id' }"
          @tap="activeTab = 'id'"
        >
          按群ID搜索
        </view>
        <view 
          class="tab-item" 
          :class="{ 'active': activeTab === 'keyword' }"
          @tap="activeTab = 'keyword'"
        >
          按名称搜索
        </view>
      </view>
      
      <!-- 按ID搜索 -->
      <view class="search-section" v-if="activeTab === 'id'">
        <view class="search-box">
          <input 
            type="text" 
            class="search-input" 
            placeholder="请输入群ID加入群聊" 
            v-model="groupId"
            maxlength="30"
          />
          <button 
            class="search-btn" 
            :disabled="isLoading || !groupId" 
            @tap="handleSearchById"
          >
            {{ isLoading ? '搜索中...' : '搜索' }}
          </button>
        </view>
        <text class="search-tip">输入完整的群ID可以找到并加入群聊</text>
      </view>
      
      <!-- 按关键词搜索 -->
      <view class="search-section" v-else>
        <view class="search-box">
          <input 
            type="text" 
            class="search-input" 
            placeholder="输入群名称关键词搜索" 
            v-model="keyword"
            maxlength="30"
          />
          <button 
            class="search-btn" 
            :disabled="isLoading || !keyword" 
            @tap="handleSearchByKeyword"
          >
            {{ isLoading ? '搜索中...' : '搜索' }}
          </button>
        </view>
        <text class="search-tip">输入群名称关键词，搜索可加入的群聊</text>
      </view>
      
      <!-- 单个搜索结果 -->
      <view class="result-section" v-if="activeTab === 'id' && searchResult">
        <view class="group-card">
          <image 
            class="group-avatar" 
            :src="searchResult.avatarUrl || '/static/default-group-avatar.png'" 
            mode="aspectFill"
          />
          <view class="group-info">
            <text class="group-name">{{ searchResult.name }}</text>
            <text class="group-id">群ID: {{ searchResult.id }}</text>
            <text class="group-description">{{ searchResult.description || '暂无群介绍' }}</text>
          </view>
          <button 
            class="join-btn" 
            :disabled="joinLoading" 
            @tap="() => handleJoin(searchResult)"
          >
            {{ joinLoading ? '加入中...' : '加入群聊' }}
          </button>
        </view>
      </view>
      
      <!-- 搜索结果列表 -->
      <view class="result-list" v-else-if="activeTab === 'keyword' && groupList.length > 0">
        <view 
          class="group-item" 
          v-for="(group, index) in groupList" 
          :key="index"
        >
          <view class="group-item-left">
            <image 
              class="group-item-avatar" 
              :src="group.avatarUrl || '/static/default-group-avatar.png'" 
              mode="aspectFill"
            />
            <view class="group-item-info">
              <text class="group-item-name">{{ group.name }}</text>
              <text class="group-item-id">群ID: {{ group.id }}</text>
              <text class="group-item-desc">{{ truncateDesc(group.description) }}</text>
            </view>
          </view>
          <button 
            class="group-item-btn" 
            :disabled="joinLoading" 
            @tap="() => handleJoin(group)"
          >
            加入
          </button>
        </view>
      </view>
      
      <!-- 无搜索结果 -->
      <view class="no-result" v-else-if="searchDone && !searchResult && activeTab === 'id'">
        <image class="empty-icon" src="/static/icons/empty-search.png" mode="aspectFit"></image>
        <text>未找到该群聊</text>
        <text class="sub-tip">请检查群ID是否正确</text>
      </view>
      
      <!-- 无搜索结果 - 关键词搜索 -->
      <view class="no-result" v-else-if="searchDone && groupList.length === 0 && activeTab === 'keyword'">
        <image class="empty-icon" src="/static/icons/empty-search.png" mode="aspectFit"></image>
        <text>未找到匹配的群聊</text>
        <text class="sub-tip">请尝试其他关键词或者直接用群ID搜索</text>
      </view>
      
      <!-- 搜索提示 -->
      <view class="search-placeholder" v-else-if="!searchDone">
        <image class="tip-icon" src="/static/icons/search-tip.png" mode="aspectFit"></image>
        <text>{{ activeTab === 'id' ? '输入群ID搜索并加入群聊' : '输入群名称关键词搜索群聊' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { getGroupById, searchGroupById, searchPublicGroups, addGroupMembers } from '@/api/group'

const activeTab = ref('id') // 'id' 或 'keyword'
const groupId = ref('')
const keyword = ref('')
const isLoading = ref(false)
const joinLoading = ref(false)
const searchResult = ref(null)
const groupList = ref([])
const searchDone = ref(false)

// 搜索群组 - 按ID
const handleSearchById = async () => {
  if (!groupId.value.trim()) {
    uni.showToast({
      title: '请输入群ID',
      icon: 'none'
    })
    return
  }
  
  try {
    isLoading.value = true
    searchResult.value = null
    searchDone.value = false
    
    // 使用新API搜索群组
    const result = await searchGroupById(groupId.value.trim())
    searchResult.value = result
    searchDone.value = true
  } catch (error) {
    console.error('搜索群组失败:', error)
    searchDone.value = true
    
    // 处理不同类型的错误
    if (error.code === 403) {
      uni.showToast({
        title: '您没有权限查看该群组',
        icon: 'none'
      })
    } else if (error.code === 404 || error.message.includes('未找到可加入的群组')) {
      uni.showToast({
        title: '未找到可加入的群组',
        icon: 'none'
      })
    } else {
      uni.showToast({
        title: '搜索失败，请稍后重试',
        icon: 'none'
      })
    }
  } finally {
    isLoading.value = false
  }
}

// 搜索群组 - 按关键词
const handleSearchByKeyword = async () => {
  if (!keyword.value.trim()) {
    uni.showToast({
      title: '请输入搜索关键词',
      icon: 'none'
    })
    return
  }
  
  try {
    isLoading.value = true
    groupList.value = []
    searchDone.value = false
    
    console.log('开始搜索群组，关键词:', keyword.value.trim())
    
    // 使用关键词搜索API
    const results = await searchPublicGroups(keyword.value.trim())
    console.log('搜索结果:', results)
    
    groupList.value = results || []
    searchDone.value = true
  } catch (error) {
    console.error('搜索群组失败:', error)
    console.error('错误详情:', JSON.stringify(error))
    searchDone.value = true
    
    uni.showToast({
      title: error.message || '搜索失败，请稍后重试',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 加入群聊
const handleJoin = async (group) => {
  if (!group || !group.id) return
  
  try {
    joinLoading.value = true
    
    // 调用加入群组API - 传递空数组表示自己加入
    // 由于后端 addGroupMembers 方法要求操作者必须是群组管理员，
    // 但新用户加入时并不是管理员，需要特殊处理
    // 这里需要后端逻辑进行调整，允许未加入的用户使用空数组参数加入群聊
    await addGroupMembers(group.id, [])
    
    uni.showToast({
      title: '已成功加入群聊',
      icon: 'success'
    })
    
    // 加入成功后，等待1.5秒后跳转到聊天页面
    setTimeout(() => {
      uni.navigateTo({
        url: `/pages/chatroom/chatroom?targetId=${group.id}&targetName=${group.name}&type=group`
      })
    }, 1500)
  } catch (error) {
    console.error('加入群聊失败:', error)
    
    // 处理不同类型的错误
    if (error.code === 403) {
      uni.showToast({
        title: '您没有权限加入该群组',
        icon: 'none'
      })
    } else if (error.code === 409) {
      uni.showToast({
        title: '您已经是该群组成员',
        icon: 'none'
      })
      
      // 如果已经是成员，直接跳转到聊天页面
      setTimeout(() => {
        uni.navigateTo({
          url: `/pages/chatroom/chatroom?targetId=${group.id}&targetName=${group.name}&type=group`
        })
      }, 1500)
    } else {
      uni.showToast({
        title: '加入失败，请稍后重试',
        icon: 'none'
      })
    }
  } finally {
    joinLoading.value = false
  }
}

// 截断描述文字
const truncateDesc = (desc) => {
  if (!desc) return '暂无群介绍'
  return desc.length > 20 ? `${desc.substring(0, 20)}...` : desc
}

// 返回上一页
const goBack = () => {
  uni.navigateBack()
}
</script>

<style lang="scss" scoped>
.join-group-container {
  min-height: 100vh;
  background-color: #f8f9fa;
}

.header {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  padding-top: calc(var(--status-bar-height) + 20rpx); /* 增加顶部安全区域 */
  background-color: #fff;
  box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.05);
  
  .back-btn {
    width: 60rpx;
    height: 60rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    color: #333;
  }
  
  .title {
    flex: 1;
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    text-align: center;
    margin-right: 60rpx; // 为了平衡back-btn的宽度
  }
}

.form-container {
  padding: 30rpx;
}

.search-tabs {
  display: flex;
  background-color: #fff;
  border-radius: 12rpx 12rpx 0 0;
  overflow: hidden;
  margin-bottom: 2rpx;
  
  .tab-item {
    flex: 1;
    text-align: center;
    padding: 24rpx 0;
    font-size: 28rpx;
    color: #666;
    position: relative;
    
    &.active {
      color: #a691ff;
      font-weight: bold;
      
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 25%;
        width: 50%;
        height: 4rpx;
        background-color: #a691ff;
        border-radius: 2rpx;
      }
    }
  }
}

.search-section {
  background-color: #fff;
  border-radius: 0 0 12rpx 12rpx;
  padding: 30rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  margin-bottom: 30rpx;
  
  .search-box {
    display: flex;
    margin-bottom: 16rpx;
    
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
  
  .search-tip {
    font-size: 24rpx;
    color: #999;
  }
}

.result-section {
  .group-card {
    background-color: #fff;
    border-radius: 12rpx;
    padding: 30rpx;
    box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
    display: flex;
    flex-direction: column;
    align-items: center;
    
    .group-avatar {
      width: 160rpx;
      height: 160rpx;
      border-radius: 80rpx;
      margin-bottom: 20rpx;
    }
    
    .group-info {
      width: 100%;
      text-align: center;
      margin-bottom: 30rpx;
      
      .group-name {
        font-size: 32rpx;
        font-weight: bold;
        color: #333;
        margin-bottom: 10rpx;
        display: block;
      }
      
      .group-id {
        font-size: 24rpx;
        color: #666;
        margin-bottom: 10rpx;
        display: block;
      }
      
      .group-description {
        font-size: 26rpx;
        color: #999;
        margin-top: 16rpx;
        display: block;
        padding: 0 30rpx;
      }
    }
    
    .join-btn {
      width: 60%;
      height: 80rpx;
      line-height: 80rpx;
      background-color: #a691ff;
      color: #fff;
      font-size: 28rpx;
      border-radius: 40rpx;
      
      &:disabled {
        background-color: #ccc;
      }
    }
  }
}

.result-list {
  background-color: #fff;
  border-radius: 12rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  
  .group-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20rpx;
    border-bottom: 1rpx solid #f0f0f0;
    
    &:last-child {
      border-bottom: none;
    }
    
    .group-item-left {
      display: flex;
      flex: 1;
      align-items: center;
      overflow: hidden;
      
      .group-item-avatar {
        width: 80rpx;
        height: 80rpx;
        border-radius: 40rpx;
        margin-right: 20rpx;
        flex-shrink: 0;
      }
      
      .group-item-info {
        flex: 1;
        overflow: hidden;
        
        .group-item-name {
          font-size: 28rpx;
          color: #333;
          font-weight: 500;
          margin-bottom: 4rpx;
          display: block;
        }
        
        .group-item-id {
          font-size: 22rpx;
          color: #666;
          margin-bottom: 4rpx;
          display: block;
        }
        
        .group-item-desc {
          font-size: 22rpx;
          color: #999;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          display: block;
        }
      }
    }
    
    .group-item-btn {
      width: 120rpx;
      height: 60rpx;
      line-height: 60rpx;
      background-color: #a691ff;
      color: #fff;
      font-size: 24rpx;
      border-radius: 30rpx;
      margin-left: 20rpx;
      flex-shrink: 0;
      
      &:disabled {
        background-color: #ccc;
      }
    }
  }
}

.no-result,
.search-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  
  .empty-icon,
  .tip-icon {
    width: 160rpx;
    height: 160rpx;
    margin-bottom: 20rpx;
  }
  
  text {
    font-size: 28rpx;
    color: #999;
    text-align: center;
  }
  
  .sub-tip {
    font-size: 24rpx;
    color: #bbb;
    margin-top: 10rpx;
  }
}
</style> 