<template>
  <view class="avatar-uploader">
    <image 
      class="avatar" 
      :src="displayAvatarUrl"
      mode="aspectFill"
      @tap="handleUpload"
    />
    <text class="upload-text">{{ hintText }}</text>
    <view class="loading-overlay" v-if="loading">
      <view class="loading-icon"></view>
    </view>
    <!-- Canvas用于图片压缩 -->
    <canvas canvas-id="compressCanvas" style="position: absolute; width: 1px; height: 1px; left: -999px;"></canvas>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { updateAvatar } from '@/api/user'
import { updateGroupAvatar } from '@/api/group'
import { chooseAndProcessImage } from '@/utils/file-upload'
import { AVATAR_CONFIG, getFullImageUrl } from '@/config/file-config'
import { baseUrl } from '@/utils/request'

const props = defineProps({
  // 类型: 'user' 或 'group'
  type: {
    type: String,
    default: 'user',
    validator: (val) => ['user', 'group'].includes(val)
  },
  // 当前头像URL
  currentAvatarUrl: {
    type: String,
    default: ''
  },
  // 当type为group时，需要提供groupId
  groupId: {
    type: String,
    default: ''
  },
  // 自定义提示文字
  hint: {
    type: String,
    default: ''
  },
  // 图片处理选项
  imageOptions: {
    type: Object,
    default: () => ({})
  }
})

// 定义事件
const emit = defineEmits(['success', 'error'])

// 内部状态
const loading = ref(false)
const avatarUrl = ref(props.currentAvatarUrl)

// 计算提示文字
const hintText = computed(() => {
  return props.hint || (props.type === 'user' ? '点击更换头像' : '点击设置群头像')
})

// 计算显示的头像URL（处理OSS URL和本地URL）
const displayAvatarUrl = computed(() => {
  if (!avatarUrl.value) {
    return getDefaultAvatar()
  }
  return getFullImageUrl(avatarUrl.value, baseUrl)
})

// 获取默认头像
const getDefaultAvatar = () => {
  return props.type === 'user' ? AVATAR_CONFIG.defaultUserAvatar : AVATAR_CONFIG.defaultGroupAvatar;
}

// 选择并上传头像
const handleUpload = async () => {
  try {
    // 图片处理默认选项 - 禁用压缩
    const defaultOptions = {
      compress: false, // 禁用压缩
      validate: true,
      maxSize: AVATAR_CONFIG.maxSize,
      allowedTypes: AVATAR_CONFIG.allowedTypes,
      compressOptions: {
        quality: 80,
        width: 400,
        height: 400
      }
    }
    
    // 合并选项
    const options = {...defaultOptions, ...props.imageOptions}
    
    // 开始加载状态
    loading.value = true
    
    // #ifdef APP-PLUS
    // APP环境下使用原生选择框
    uni.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        try {
          if (!res.tempFilePaths || !res.tempFilePaths.length) {
            loading.value = false
            return
          }
          
          const filePath = res.tempFilePaths[0]
          const tempFile = res.tempFiles[0]
          
          console.log('选择头像成功:', filePath)
          
          let result
          
          // 根据类型上传头像
          if (props.type === 'user') {
            console.log('开始上传用户头像')
            
            // 构建文件对象
            const file = {
              path: filePath,
              name: tempFile?.name || getFileNameFromPath(filePath),
              size: tempFile?.size || 0,
              type: tempFile?.type || 'image/jpeg',
              _isUniAppFile: true
            }
            
            // 调用头像上传API
            result = await updateAvatar(file)
          } else if (props.type === 'group') {
            if (!props.groupId) {
              throw new Error('上传群头像需要提供groupId')
            }
            console.log('开始上传群组头像, 群组ID:', props.groupId)
            
            // 构建文件对象
            const file = {
              path: filePath,
              name: tempFile?.name || getFileNameFromPath(filePath),
              size: tempFile?.size || 0,
              type: tempFile?.type || 'image/jpeg',
              _isUniAppFile: true
            }
            
            result = await updateGroupAvatar(props.groupId, file)
          }
          
          console.log('头像上传结果:', result)
          
          // 更新本地显示的URL
          if (result) {
            avatarUrl.value = result
            
            // 通知父组件上传成功
            emit('success', result)
            
            uni.showToast({
              title: '头像上传成功',
              icon: 'success'
            })
          } else {
            console.error('上传结果为空')
            throw new Error('上传失败，服务器没有返回有效的URL')
          }
        } catch (error) {
          console.error('上传头像失败:', error)
          uni.showToast({
            title: '上传失败: ' + (error.message || '未知错误'),
            icon: 'none'
          })
        } finally {
          loading.value = false
        }
      },
      fail: (err) => {
        console.error('选择头像失败:', err)
        uni.showToast({
          title: '选择头像失败',
          icon: 'none'
        })
        loading.value = false
      }
    })
    // #endif
    
    // #ifndef APP-PLUS
    // 非APP环境使用原有的处理方式
    console.log('开始选择图片(禁用压缩)...')
    const filePath = await chooseAndProcessImage(options)
    
    // 用户取消选择
    if (!filePath) {
      console.log('用户取消选择图片')
      loading.value = false
      return
    }
    
    console.log('使用原始图片，开始上传:', filePath)
    
    let result
    
    // 根据类型上传头像
    if (props.type === 'user') {
      console.log('开始上传用户头像')
      result = await updateAvatar(filePath)
    } else if (props.type === 'group') {
      if (!props.groupId) {
        throw new Error('上传群头像需要提供groupId')
      }
      console.log('开始上传群组头像, 群组ID:', props.groupId)
      result = await updateGroupAvatar(props.groupId, filePath)
    }
    
    console.log('头像上传结果:', result)
    
    // 更新本地显示的URL
    if (result) {
      avatarUrl.value = result
      
      // 通知父组件上传成功
      emit('success', result)
      
      uni.showToast({
        title: '头像上传成功',
        icon: 'success'
      })
    } else {
      console.error('上传结果为空')
      throw new Error('上传失败，服务器没有返回有效的URL')
    }
    // #endif
  } catch (error) {
    console.error('上传头像失败:', error)
    uni.showToast({
      title: '上传失败: ' + (error.message || '未知错误'),
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 从路径获取文件名
const getFileNameFromPath = (path) => {
  if (!path) return 'avatar.jpg'
  return path.split('/').pop() || 'avatar.jpg'
}

// 暴露方法给父组件使用
defineExpose({
  // 手动设置头像URL
  setAvatarUrl(url) {
    avatarUrl.value = url
  },
  // 手动触发上传
  triggerUpload() {
    handleUpload()
  }
})
</script>

<style>
.avatar-uploader {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 20rpx 0;
}

.avatar {
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  border: 4rpx solid #f0f0f0;
  background-color: #f5f5f5;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.1);
}

.upload-text {
  font-size: 26rpx;
  color: #666;
  margin-top: 10rpx;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: rgba(255, 255, 255, 0.7);
  border-radius: 50%;
}

.loading-icon {
  width: 60rpx;
  height: 60rpx;
  border: 4rpx solid #a691ff;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style> 