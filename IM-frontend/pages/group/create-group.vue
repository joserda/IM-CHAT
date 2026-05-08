<template>
  <view class="create-group-container">
    <!-- 头部 -->
    <view class="header">
      <view class="back-btn" @tap="goBack">
        <text class="iconfont fa-icon">&#xf053;</text>
      </view>
      <view class="title">创建群聊</view>
      <button 
        class="create-btn" 
        :disabled="submitLoading || !groupForm.name" 
        @tap="createGroup"
      >
        {{ submitLoading ? '创建中...' : '创建' }}
      </button>
    </view>
    
    <!-- 创建表单 -->
    <view class="form-container">
      <!-- 群头像 -->
      <view class="avatar-section">
        <!-- 使用AvatarUploader组件 -->
        <AvatarUploader
          type="group"
          hint="点击设置群头像(可选)"
          @success="handleAvatarSuccess"
        />
      </view>
      
      <!-- 表单内容 -->
      <view class="form-section">
        <view class="form-group">
          <text class="form-label required">群聊名称</text>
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
        
        <!-- 成员选择 -->
        <view class="form-group">
          <view class="member-header">
            <text class="form-label">添加群成员</text>
            <text class="select-count">已选 {{ selectedMembers.length }} 人</text>
          </view>
          
          <!-- 搜索框 -->
          <view class="search-box">
            <input 
              type="text" 
              class="search-input" 
              placeholder="搜索联系人" 
              v-model="searchKeyword"
              @input="searchContacts"
            />
            <text class="fa-icon search-icon">&#xf002;</text>
          </view>
          
          <!-- 已选成员展示 -->
          <view class="selected-members" v-if="selectedMembers.length > 0">
            <view 
              class="member-item" 
              v-for="(member, index) in selectedMembers" 
              :key="member.id"
            >
              <image 
                class="member-avatar" 
                :src="member.avatarUrl || '/static/default-avatar.png'" 
                mode="aspectFill"
              />
              <text class="member-name">{{ member.nickname || member.username }}</text>
              <text class="remove-icon fa-icon" @tap="removeMember(index)">&#xf00d;</text>
            </view>
          </view>
          
          <!-- 联系人列表 -->
          <view class="contact-list">
            <view 
              class="contact-item" 
              v-for="contact in filteredContacts" 
              :key="contact.id"
              @tap="addMember(contact)"
            >
              <image 
                class="contact-avatar" 
                :src="contact.avatarUrl || '/static/default-avatar.png'" 
                mode="aspectFill"
              />
              <view class="contact-info">
                <text class="contact-name">{{ contact.nickname || contact.username }}</text>
                <text class="contact-status" v-if="isSelected(contact.id)">已选</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useUserStore } from '@/pinia/user'
import { createGroup as createGroupApi } from '@/api/group'
import { getFriendList } from '@/api/friendship'
import AvatarUploader from '@/components/AvatarUploader.vue'

const userStore = useUserStore()
const submitLoading = ref(false)
const createdGroupId = ref('')

// 群组表单
const groupForm = reactive({
  name: '',
  description: '',
  avatarUrl: ''
})

// 成员选择相关
const contacts = ref([])
const selectedMembers = ref([])
const searchKeyword = ref('')

// 根据关键词过滤联系人
const filteredContacts = computed(() => {
  if (!searchKeyword.value) {
    return contacts.value
  }
  
  const keyword = searchKeyword.value.toLowerCase()
  return contacts.value.filter(contact => {
    const nickname = (contact.nickname || '').toLowerCase()
    const username = (contact.username || '').toLowerCase()
    return nickname.includes(keyword) || username.includes(keyword)
  })
})

// 检查联系人是否已选择
const isSelected = (id) => {
  return selectedMembers.value.some(member => member.id === id)
}

// 加载好友列表
const loadContacts = async () => {
  try {
    const result = await getFriendList()
    contacts.value = result || []
  } catch (error) {
    console.error('获取联系人列表失败:', error)
    uni.showToast({
      title: '获取联系人失败',
      icon: 'none'
    })
  }
}

// 搜索联系人
const searchContacts = () => {
  // 通过计算属性filteredContacts自动过滤
}

// 添加成员
const addMember = (contact) => {
  if (!isSelected(contact.id)) {
    selectedMembers.value.push(contact)
  }
}

// 移除成员
const removeMember = (index) => {
  selectedMembers.value.splice(index, 1)
}

// 头像上传成功回调
const handleAvatarSuccess = (url) => {
  // 更新表单中的头像URL
  groupForm.avatarUrl = url
}

// 创建群组
const createGroup = async () => {
  // 表单验证
  if (!groupForm.name) {
    uni.showToast({
      title: '请输入群组名称',
      icon: 'none'
    })
    return
  }
  
  try {
    submitLoading.value = true
    
    // 获取选中成员ID数组
    const memberIds = selectedMembers.value.map(member => member.id)
    
    // 创建群组
    const result = await createGroupApi(
      groupForm.name, 
      groupForm.description, 
      memberIds
    )
    
    createdGroupId.value = result.id
    
    uni.showToast({
      title: '创建群聊成功',
      icon: 'success'
    })
    
    // 返回上一页或跳转到群聊页面
    setTimeout(() => {
      uni.redirectTo({
        url: `/pages/chatroom/chatroom?targetId=${createdGroupId.value}&targetName=${groupForm.name}&type=group`
      })
    }, 1500)
  } catch (error) {
    console.error('创建群组失败:', error)
    uni.showToast({
      title: '创建失败，请稍后重试',
      icon: 'none'
    })
  } finally {
    submitLoading.value = false
  }
}

// 返回上一页
const goBack = () => {
  uni.navigateBack()
}

// 页面加载时
onMounted(() => {
  loadContacts()
})
</script>

<style>
.create-group-container {
  min-height: 100vh;
  background-color: #f8f9fa;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  padding-top: calc(var(--status-bar-height) + 20rpx); /* 增加顶部安全区域 */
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

.create-btn {
  height: 70rpx;
  line-height: 70rpx;
  padding: 0 30rpx;
  font-size: 28rpx;
  background-color: #a691ff;
  color: #fff;
}

.create-btn[disabled] {
  background-color: #cccccc;
  color: #999999;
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

.form-section {
  background-color: #fff;
  border-radius: 20rpx;
  padding: 30rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.form-group {
  margin-bottom: 30rpx;
}

.form-label {
  display: block;
  font-size: 28rpx;
  color: #333;
  margin-bottom: 15rpx;
}

.required:after {
  content: '*';
  color: #f56c6c;
  margin-left: 4rpx;
}

.form-input {
  width: 100%;
  height: 80rpx;
  border: 1px solid #e4e7ed;
  border-radius: 8rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.form-textarea {
  width: 100%;
  height: 200rpx;
  border: 1px solid #e4e7ed;
  border-radius: 8rpx;
  padding: 20rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.member-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15rpx;
}

.select-count {
  font-size: 24rpx;
  color: #666;
}

.search-box {
  position: relative;
  margin-bottom: 20rpx;
}

.search-input {
  width: 100%;
  height: 80rpx;
  border: 1px solid #e4e7ed;
  border-radius: 40rpx;
  padding: 0 80rpx 0 30rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.search-icon {
  position: absolute;
  right: 30rpx;
  top: 50%;
  transform: translateY(-50%);
  color: #999;
}

.selected-members {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-bottom: 20rpx;
}

.member-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  width: 120rpx;
}

.member-avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50rpx;
  margin-bottom: 10rpx;
}

.member-name {
  font-size: 24rpx;
  color: #333;
  margin-top: 10rpx;
  text-align: center;
  width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.remove-icon {
  position: absolute;
  top: -10rpx;
  right: -10rpx;
  width: 40rpx;
  height: 40rpx;
  line-height: 36rpx;
  text-align: center;
  background-color: #f56c6c;
  color: #fff;
  border-radius: 50%;
  font-size: 30rpx;
}

.contact-list {
  max-height: 600rpx;
  overflow-y: auto;
}

.contact-item {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1px solid #eee;
}

.contact-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 40rpx;
  margin-right: 20rpx;
}

.contact-info {
  flex: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.contact-name {
  font-size: 28rpx;
  color: #333;
}

.contact-status {
  font-size: 24rpx;
  color: #a691ff;
}
</style> 