<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/pinia/user'
import { getGroupById, updateGroup } from '@/api/group'
import AvatarUploader from '@/components/AvatarUploader.vue'

const userStore = useUserStore()
const groupId = ref('')
const isLoading = ref(true)
const submitLoading = ref(false)

// 群组表单
const groupForm = ref({
  name: '',
  description: '',
  avatarUrl: ''
})

// 获取群组信息
const getGroupInfo = async () => {
  try {
    isLoading.value = true
    const result = await getGroupById(groupId.value)
    
    // 初始化表单
    groupForm.value = {
      name: result.name || '',
      description: result.description || '',
      avatarUrl: result.avatarUrl || ''
    }
    
    console.log('获取群组信息成功', result)
  } catch (error) {
    console.error('获取群组信息失败:', error)
    uni.showToast({
      title: '获取群组信息失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
  }
}

// 保存群组信息
const saveGroupInfo = async () => {
  // 表单验证
  if (!groupForm.value.name) {
    uni.showToast({
      title: '请输入群组名称',
      icon: 'none'
    })
    return
  }
  
  try {
    submitLoading.value = true
    
    // 更新群组信息
    await updateGroup(groupId.value, groupForm.value)
    
    uni.showToast({
      title: '保存成功',
      icon: 'success'
    })
    
    // 返回上一页
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    console.error('保存群组信息失败:', error)
    uni.showToast({
      title: '保存失败，请稍后重试',
      icon: 'none'
    })
  } finally {
    submitLoading.value = false
  }
}

// 头像上传成功回调
const handleAvatarSuccess = (url) => {
  // 更新表单中的头像URL
  groupForm.value.avatarUrl = url
}

// 取消编辑
const cancelEdit = () => {
  uni.navigateBack()
}

// 页面加载时获取群组信息
onMounted(() => {
  // 获取页面参数
  const pages = getCurrentPages();
  const page = pages[pages.length - 1];
  const options = page.$page ? page.$page.options : page.options;
  
  groupId.value = options.id || '';
  console.log('编辑群聊页面参数:', options);
  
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

// 定义页面生命周期钩子
defineExpose({
  onShow() {
    // 页面显示时刷新群组信息
    if (groupId.value) {
      getGroupInfo()
    }
  }
})
</script>

<template>
  <view class="edit-group-container">
    <!-- 头部 -->
    <view class="header">
      <view class="back-btn" @tap="cancelEdit">
        <text class="iconfont">←</text>
      </view>
      <view class="title">编辑群聊</view>
      <button 
        class="save-btn" 
        :disabled="submitLoading || !groupForm.name" 
        @tap="saveGroupInfo"
      >
        {{ submitLoading ? '保存中...' : '保存' }}
      </button>
    </view>
    
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading">
      <text>加载中...</text>
    </view>
    
    <!-- 编辑表单 -->
    <view class="form-container" v-else>
      <!-- 群头像 -->
      <view class="avatar-section">
        <!-- 使用AvatarUploader组件 -->
        <AvatarUploader
          type="group"
          :groupId="groupId"
          :currentAvatarUrl="groupForm.avatarUrl"
          hint="点击更换群头像"
          @success="handleAvatarSuccess"
        />
      </view>
      
      <!-- 表单内容 -->
      <view class="form-section">
        <view class="form-group">
          <text class="form-label">群聊名称</text>
          <input 
            type="text" 
            class="form-input" 
            placeholder="请输入群聊名称" 
            v-model="groupForm.name"
            maxlength="20"
          />
        </view>
        
        <view class="form-group">
          <text class="form-label">群聊简介</text>
          <textarea 
            class="form-textarea" 
            placeholder="介绍一下这个群聊吧" 
            v-model="groupForm.description"
            maxlength="100"
          />
        </view>
      </view>
    </view>
  </view>
</template>

<style>
.edit-group-container {
  min-height: 100vh;
  background-color: #f8f9fa;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  padding-top: calc(var(--status-bar-height) + 20rpx);
  background-color: #fff;
  border-bottom: 1px solid #eee;
}

.back-btn {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.title {
  font-size: 36rpx;
  font-weight: bold;
  flex: 1;
  text-align: center;
}

.save-btn {
  height: 70rpx;
  line-height: 70rpx;
  padding: 0 30rpx;
  font-size: 28rpx;
  background-color: #a691ff;
  color: #fff;
  border-radius: 35rpx;
}

.save-btn[disabled] {
  background-color: #ccc;
  color: #fff;
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400rpx;
}

.form-container {
  padding: 30rpx;
}

.avatar-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 40rpx;
}

.group-avatar {
  width: 160rpx;
  height: 160rpx;
  border-radius: 16rpx;
  margin-bottom: 10rpx;
}

.upload-text {
  font-size: 24rpx;
  color: #a691ff;
}

.form-section {
  background-color: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
}

.form-group {
  margin-bottom: 30rpx;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-label {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 20rpx;
  display: block;
}

.form-input {
  width: 100%;
  height: 80rpx;
  border: 1px solid #e5e5e5;
  border-radius: 8rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.form-textarea {
  width: 100%;
  height: 160rpx;
  border: 1px solid #e5e5e5;
  border-radius: 8rpx;
  padding: 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}
</style> 