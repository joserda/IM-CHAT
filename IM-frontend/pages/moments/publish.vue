<script setup>
import { ref, reactive, onMounted } from 'vue'
import { publishMoment, uploadMomentImages } from '@/api/moment'
import { getTokenFromStorage } from '@/utils/auth'
import { baseUrl } from '@/utils/request'

// 发布内容
const content = ref('')
// 图片列表
const imageUrls = ref([])
// 是否正在提交
const isSubmitting = ref(false)
// 隐私设置
const privacyLevel = ref('public')
// 隐私选项
const privacyOptions = reactive([
  { value: 'public', label: '公开' },
  { value: 'friends', label: '仅好友可见' },
  { value: 'private', label: '仅自己可见' }
])

// 图片上传进度
const uploadProgress = ref(0)
const isUploading = ref(false)

// 错误提示信息
const errorMessage = ref('')
const showError = ref(false)

// 草稿状态
const isDraft = ref(false)

// 返回上一页
const goBack = () => {
  uni.navigateBack()
}

// 选择图片
const chooseImage = () => {
  // 检查图片数量限制
  if (imageUrls.value.length >= 9) {
    uni.showToast({
      title: '最多只能上传9张图片',
      icon: 'none'
    })
    return
  }

  uni.chooseImage({
    count: 9 - imageUrls.value.length,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      // 处理临时文件路径
      const tempFilePaths = res.tempFilePaths
      for (let i = 0; i < tempFilePaths.length; i++) {
        imageUrls.value.push(tempFilePaths[i])
      }
    },
    fail: (err) => {
      console.error('选择图片失败', err)
    }
  })
}

// 移除图片
const removeImage = (index) => {
  imageUrls.value.splice(index, 1)
}

// 预览图片
const previewImage = (current) => {
  uni.previewImage({
    urls: imageUrls.value,
    current
  })
}

// 显示错误信息
const showErrorMessage = (message) => {
  errorMessage.value = message
  showError.value = true
  setTimeout(() => {
    showError.value = false
  }, 3000)
}

// 保存草稿
const saveDraft = () => {
  try {
    // 保存到本地存储
    const draft = {
      content: content.value,
      imagePaths: imageUrls.value,
      privacyLevel: privacyLevel.value,
      timestamp: new Date().getTime()
    }
    
    uni.setStorage({
      key: 'moment_draft',
      data: JSON.stringify(draft),
      success: () => {
        isDraft.value = true
        uni.showToast({
          title: '草稿已保存',
          icon: 'success'
        })
      }
    })
  } catch (error) {
    console.error('保存草稿失败', error)
    showErrorMessage('保存草稿失败')
  }
}

// 加载草稿
const loadDraft = () => {
  uni.getStorage({
    key: 'moment_draft',
    success: (res) => {
      try {
        const draft = JSON.parse(res.data)
        
        // 检查草稿是否过期（24小时过期）
        const now = new Date().getTime()
        const draftTime = draft.timestamp || 0
        const expireTime = 24 * 60 * 60 * 1000 // 24小时
        
        if (now - draftTime > expireTime) {
          // 草稿过期，删除
          uni.removeStorage({ key: 'moment_draft' })
          return
        }
        
        // 提示用户是否恢复草稿
        uni.showModal({
          title: '发现未发布的草稿',
          content: '是否恢复上次编辑的内容？',
          success: (res) => {
            if (res.confirm) {
              // 恢复草稿内容
              content.value = draft.content || ''
              imageUrls.value = draft.imagePaths || []
              privacyLevel.value = draft.privacyLevel || 'public'
              isDraft.value = true
            } else {
              // 删除草稿
              uni.removeStorage({ key: 'moment_draft' })
            }
          }
        })
      } catch (error) {
        console.error('解析草稿失败', error)
        uni.removeStorage({ key: 'moment_draft' })
      }
    }
  })
}

// 删除草稿
const deleteDraft = () => {
  uni.removeStorage({
    key: 'moment_draft',
    success: () => {
      isDraft.value = false
    }
  })
}

// 上传图片到服务器
const uploadImages = async () => {
  if (imageUrls.value.length === 0) {
    return []
  }

  try {
    isUploading.value = true
    uploadProgress.value = 0
    
    // 使用uni-app的上传方法
    const uploadPromises = imageUrls.value.map((filePath, index) => {
      return new Promise((resolve, reject) => {
        // 获取token，去掉可能已有的Bearer前缀
        const token = getTokenFromStorage()
        const authHeader = token.startsWith('Bearer ') ? token.substring(7) : token
        
        const uploadTask = uni.uploadFile({
          url: baseUrl + '/moments/upload/images', // 使用baseUrl变量
          filePath,
          name: 'files',
          header: {
            // 使用纯token，不加Bearer前缀
            Authorization: authHeader
          },
          success: (res) => {
            console.log('上传响应:', res)
            if (res.statusCode === 200) {
              try {
                const data = JSON.parse(res.data)
                if (data.code === 200) {
                  resolve(data.data)
                } else {
                  reject(new Error(data.message || '上传失败'))
                }
              } catch (error) {
                reject(new Error('解析响应失败'))
              }
            } else {
              reject(new Error(`上传失败，状态码: ${res.statusCode}`))
            }
          },
          fail: (err) => {
            console.error("上传失败:", err)
            reject(err)
          }
        })
        
        // 监听上传进度
        uploadTask.onProgressUpdate((res) => {
          // 更新单个文件的进度
          const totalProgress = (index / imageUrls.value.length) * 100 + 
                               (res.progress / imageUrls.value.length)
          uploadProgress.value = totalProgress
        })
      })
    })
    
    // 等待所有图片上传完成
    const results = await Promise.all(uploadPromises)
    return results.flat() // 处理可能的嵌套数组
  } catch (error) {
    console.error('上传图片失败', error)
    showErrorMessage('上传图片失败: ' + (error.message || '未知错误'))
    throw error
  } finally {
    isUploading.value = false
  }
}

// 提交动态
const handleSubmit = async () => {
  // 内容检查
  if (!content.value.trim() && imageUrls.value.length === 0) {
    showErrorMessage('请输入内容或上传图片')
    return
  }

  // 防止重复提交
  if (isSubmitting.value) {
    return
  }

  isSubmitting.value = true

  try {
    // 显示加载提示
    uni.showLoading({
      title: '发布中...'
    })

    let finalImageUrls = []
    // 如果有图片，先上传图片
    if (imageUrls.value.length > 0) {
      finalImageUrls = await uploadImages()
    }

    // 提交动态数据
    await publishMoment(content.value, finalImageUrls, privacyLevel.value)

    // 发布成功提示
    uni.hideLoading()
    uni.showToast({
      title: '发布成功',
      icon: 'success',
      duration: 2000
    })

    // 删除草稿
    deleteDraft()

    // 延迟后返回上一页
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (error) {
    console.error('发布动态失败', error)
    uni.hideLoading()
    showErrorMessage('发布失败: ' + (error.message || '请重试'))
  } finally {
    isSubmitting.value = false
  }
}

// 取消编辑
const cancelEdit = () => {
  // 如果有内容且未保存为草稿，提示用户
  if ((content.value.trim() || imageUrls.value.length > 0) && !isDraft.value) {
    uni.showModal({
      title: '保存草稿',
      content: '是否将当前编辑内容保存为草稿？',
      confirmText: '保存',
      cancelText: '不保存',
      success: (res) => {
        if (res.confirm) {
          // 保存草稿
          saveDraft()
          // 返回上一页
          setTimeout(() => {
            uni.navigateBack()
          }, 500)
        } else {
          // 不保存，直接返回
          uni.navigateBack()
        }
      }
    })
  } else {
    // 没有内容或已是草稿，直接返回
    uni.navigateBack()
  }
}

// 页面初始化时加载草稿
onMounted(() => {
  loadDraft()
})
</script>

<template>
  <view class="publish-container publish-page-header">
    <!-- 顶部导航 -->
    <view class="navbar">
      <view class="nav-left" @tap="cancelEdit">
        <text>取消</text>
      </view>
      <view class="nav-title">
        <text>发布动态</text>
      </view>
      <view class="nav-right" @tap="handleSubmit">
        <text>发布</text>
      </view>
    </view>

    <!-- 内容区域 -->
    <view class="content-area">
      <!-- 文本输入 -->
      <textarea
        class="content-input"
        v-model="content"
        placeholder="分享你的生活..."
        maxlength="500"
        auto-height
      />

      <!-- 图片预览区域 -->
      <view class="image-grid" v-if="imageUrls.length > 0">
        <view 
          class="image-item" 
          v-for="(image, index) in imageUrls" 
          :key="index"
        >
          <image 
            :src="image" 
            mode="aspectFill" 
            class="preview-image"
            @tap="() => previewImage(image)"
          />
          <view class="remove-icon" @tap="() => removeImage(index)">×</view>
        </view>
      </view>

      <!-- 图片上传按钮 -->
      <view class="upload-button" @tap="chooseImage" v-if="imageUrls.length < 9">
        <text class="upload-icon">+</text>
        <text class="upload-text">添加图片</text>
      </view>

      <!-- 上传进度条 -->
      <view class="progress-container" v-if="isUploading">
        <view class="progress-text">上传进度: {{ Math.floor(uploadProgress) }}%</view>
        <view class="progress-bar">
          <view class="progress-fill" :style="{ width: uploadProgress + '%' }"></view>
        </view>
      </view>

      <!-- 隐私设置 -->
      <view class="privacy-setting">
        <text class="setting-label">可见范围</text>
        <picker 
          :value="privacyLevel" 
          :range="privacyOptions"
          range-key="label"
          @change="(e) => privacyLevel = privacyOptions[e.detail.value].value"
        >
          <view class="picker-value">
            {{ privacyOptions.find(option => option.value === privacyLevel).label }}
            <text class="picker-arrow">▼</text>
          </view>
        </picker>
      </view>

      <!-- 草稿状态 -->
      <view class="draft-status" v-if="isDraft">
        <text>草稿已保存</text>
      </view>

      <!-- 底部操作栏 -->
      <view class="bottom-actions">
        <view class="action-button" @tap="saveDraft">
          <text>保存草稿</text>
        </view>
      </view>
    </view>

    <!-- 错误提示 -->
    <view class="error-message" v-if="showError">
      {{ errorMessage }}
    </view>
  </view>
</template>

<style lang="scss" scoped>
.publish-container {
  min-height: 100vh;
  background-color: #fff;
  display: flex;
  flex-direction: column;
}

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 30rpx;
  background-color: #fff;
  border-bottom: 1rpx solid #f0f0f0;
}

.nav-left,
.nav-right {
  font-size: 28rpx;
  color: #a691ff;
}

.nav-right {
  font-weight: 500;
}

.nav-title {
  font-size: 32rpx;
  color: #333;
  font-weight: 500;
}

.content-area {
  flex: 1;
  padding: 30rpx;
}

.content-input {
  width: 100%;
  min-height: 200rpx;
  font-size: 30rpx;
  color: #333;
  line-height: 1.6;
  padding: 0;
  margin-bottom: 30rpx;
}

.image-grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -10rpx;
}

.image-item {
  width: calc(33.33% - 20rpx);
  margin: 10rpx;
  position: relative;
  border-radius: 10rpx;
  overflow: hidden;
}

.preview-image {
  width: 100%;
  height: 200rpx;
  display: block;
}

.remove-icon {
  position: absolute;
  top: 0;
  right: 0;
  width: 40rpx;
  height: 40rpx;
  background-color: rgba(0, 0, 0, 0.6);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  z-index: 1;
}

.upload-button {
  margin-top: 20rpx;
  width: calc(33.33% - 20rpx);
  height: 200rpx;
  background-color: #f9f9f9;
  border: 2rpx dashed #ddd;
  border-radius: 10rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.upload-icon {
  font-size: 48rpx;
  color: #999;
  line-height: 1;
  margin-bottom: 10rpx;
}

.upload-text {
  font-size: 24rpx;
  color: #999;
}

.privacy-setting {
  margin-top: 40rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  border-top: 1rpx solid #f0f0f0;
}

.setting-label {
  font-size: 28rpx;
  color: #666;
}

.picker-value {
  font-size: 28rpx;
  color: #333;
  padding: 10rpx 20rpx;
}

.picker-arrow {
  font-size: 24rpx;
  color: #999;
  margin-left: 10rpx;
}

.progress-container {
  margin-top: 40rpx;
  margin-bottom: 40rpx;
}

.progress-text {
  font-size: 28rpx;
  color: #333;
  margin-bottom: 10rpx;
}

.progress-bar {
  width: 100%;
  height: 20rpx;
  background-color: #f0f0f0;
  border-radius: 10rpx;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background-color: #a691ff;
}

.draft-status {
  margin-top: 40rpx;
  padding: 20rpx;
  background-color: #f9f9f9;
  border-radius: 10rpx;
  text-align: center;
}

.bottom-actions {
  margin-top: 40rpx;
  display: flex;
  justify-content: center;
}

.action-button {
  padding: 20rpx 40rpx;
  background-color: #a691ff;
  color: #fff;
  border-radius: 10rpx;
  font-size: 28rpx;
  font-weight: 500;
}

.error-message {
  margin-top: 40rpx;
  padding: 20rpx;
  background-color: #ffd7d7;
  color: #ff3b3b;
  border-radius: 10rpx;
  text-align: center;
}
</style> 