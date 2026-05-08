<script setup>
import { ref, onMounted, defineExpose } from 'vue'
import { 
  getMomentDetail, 
  getMomentLikes, 
  getMomentComments, 
  toggleLikeMoment, 
  commentMoment,
  deleteMoment,
  deleteComment
} from '@/api/moment'
import { useUserStore } from '@/pinia/user'

// 获取用户store
const userStore = useUserStore()

// 页面参数
const momentId = ref('')
// 动态详情
const momentDetail = ref(null)
// 当前活跃的选项卡
const activeTab = ref('comment')
// 点赞列表
const likeList = ref([])
// 评论列表
const commentList = ref([])
// 评论内容
const commentContent = ref('')
// 是否已点赞
const hasLiked = ref(false)
// 是否正在加载
const isLoading = ref(true)
// 是否正在提交评论
const isSubmittingComment = ref(false)
// 是否是自己的动态
const isOwnMoment = ref(false)
// 是否加载失败
const isLoadFailed = ref(false)
// 错误信息
const errorMessage = ref('')

// 获取完整的图片URL
const getFullImageUrl = (url) => {
  if (!url) return '/static/default-avatar.png'
  if (url.startsWith('http')) return url
  return url
}

// 处理返回按钮点击
const handleBack = () => {
  uni.navigateBack()
}

// 显示操作菜单
const showActionMenu = () => {
  uni.showActionSheet({
    itemList: ['删除'],
    success: (res) => {
      if (res.tapIndex === 0) {
        handleDeleteMoment()
      }
    }
  })
}

// 根据图片数量获取CSS网格类名
const getCssGridClass = (count) => {
  if (count <= 1) return '1'
  if (count <= 4) return '2'
  return '3'
}

// 可以删除评论的条件
const canDeleteComment = (comment) => {
  // 检查参数和登录状态
  if (!comment || !comment.comment || !comment.user || !userStore.userInfo) {
    return false
  }
  
  // 如果是自己的动态，可以删除任何评论
  if (isOwnMoment.value) {
    return true
  }
  
  // 如果是自己发的评论，也可以删除
  return comment.user.id === userStore.userInfo.id
}

// 提示删除评论
const promptDeleteComment = (commentId) => {
  if (!commentId) return
  handleDeleteComment(commentId)
}

// 导航到用户资料页
const navigateToUserProfile = (userId) => {
  if (!userId) {
    console.warn('无法导航到用户资料页：用户ID为空')
    return
  }
  
  console.log('导航到用户资料页', userId)
  
  // 检查是否是当前用户
  const currentUserId = userStore.userInfo ? userStore.userInfo.id : null
  const isSelf = currentUserId && userId === currentUserId
  
  if (isSelf) {
    // 导航到个人资料页
    uni.navigateTo({
      url: '/pages/mine/profile/profile',
      fail: (err) => {
        console.error('导航到个人资料页失败', err)
        uni.showToast({
          title: '导航失败',
          icon: 'none'
        })
      }
    })
  } else {
    // 导航到其他用户的资料页
    uni.navigateTo({
      url: `/pages/contacts/profile?userId=${userId}`,
      fail: (err) => {
        console.error('导航到用户资料页失败', err)
        uni.showToast({
          title: '导航失败',
          icon: 'none'
        })
      }
    })
  }
}

// 切换选项卡
const switchTab = (tab) => {
  activeTab.value = tab
}

// 格式化时间
const formatTime = (timeString) => {
  if (!timeString) return '未知时间'
  
  try {
    const date = new Date(timeString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    // 小于1分钟
    if (diff < 60 * 1000) {
      return '刚刚'
    }
    
    // 小于1小时
    if (diff < 60 * 60 * 1000) {
      return Math.floor(diff / (60 * 1000)) + '分钟前'
    }
    
    // 小于24小时
    if (diff < 24 * 60 * 60 * 1000) {
      return Math.floor(diff / (60 * 60 * 1000)) + '小时前'
    }
    
    // 小于30天
    if (diff < 30 * 24 * 60 * 60 * 1000) {
      return Math.floor(diff / (24 * 60 * 60 * 1000)) + '天前'
    }
    
    // 格式化为年月日
    return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
  } catch (e) {
    console.error('时间格式化错误', e)
    return '未知时间'
  }
}

// 获取动态详情
const fetchMomentDetail = async () => {
  if (!momentId.value) {
    throw new Error('动态ID为空，无法获取详情')
  }
  
  try {
    console.log('获取动态详情, ID:', momentId.value)
    const result = await getMomentDetail(momentId.value)
    
    console.log('动态详情结果:', result)
    
    if (!result) {
      throw new Error('获取动态详情失败，返回数据为空')
    }
    
    // 数据规范化处理
    // 确保 moment 对象存在
    if (!result.moment) {
      result.moment = {}
      console.warn('动态详情中缺少 moment 对象')
    }
    
    // 确保 user 对象存在
    if (!result.user) {
      result.user = {}
      console.warn('动态详情中缺少 user 对象')
    }
    
    // 确保 imageUrls 数组存在
    if (!result.imageUrls) {
      result.imageUrls = []
      console.warn('动态详情中缺少 imageUrls 数组')
    }
    
    momentDetail.value = result
    hasLiked.value = result.isLiked || false
    
    // 检查是否是自己的动态，确保安全访问
    const currentUserId = userStore.userInfo ? userStore.userInfo.id : null
    const momentUserId = result.user ? result.user.id : null
    
    isOwnMoment.value = result.isOwner || (currentUserId && momentUserId && currentUserId == momentUserId)
    
    console.log('是否是自己的动态:', isOwnMoment.value)
    
    // 重置错误状态
    isLoadFailed.value = false
    errorMessage.value = ''
    
    return result
  } catch (error) {
    console.error('获取动态详情失败', error)
    isLoadFailed.value = true
    errorMessage.value = error?.message || '获取动态详情失败'
    
    uni.showToast({
      title: '获取动态详情失败',
      icon: 'none'
    })
    throw error
  }
}

// 获取点赞列表
const fetchLikeList = async () => {
  if (!momentId.value) {
    console.warn('动态ID为空，无法获取点赞列表')
    return []
  }
  
  try {
    console.log('获取点赞列表，动态ID:', momentId.value)
    const result = await getMomentLikes(momentId.value)
    console.log('获取到点赞列表:', result)
    
    // 确保返回的是数组
    likeList.value = Array.isArray(result) ? result : []
    return likeList.value
  } catch (error) {
    console.error('获取点赞列表失败', error)
    likeList.value = []
    return []
  }
}

// 获取评论列表
const fetchCommentList = async () => {
  if (!momentId.value) {
    console.warn('动态ID为空，无法获取评论列表')
    return []
  }
  
  try {
    console.log('获取评论列表，动态ID:', momentId.value)
    const result = await getMomentComments(momentId.value)
    console.log('获取到评论列表:', result)
    
    // 确保返回的是数组
    if (!Array.isArray(result)) {
      console.warn('返回的评论列表不是数组格式:', result)
      commentList.value = []
      return []
    }
    
    // 确保每个评论对象都有必要的属性
    commentList.value = result.map(item => {
      // 创建新的对象，避免修改原始对象
      const commentItem = { ...item }
      
      if (!commentItem.comment) {
        commentItem.comment = {}
        console.warn('评论对象缺少comment子对象')
      }
      
      if (!commentItem.user) {
        commentItem.user = {}
        console.warn('评论对象缺少user子对象')
      }
      
      return commentItem
    })
    
    return commentList.value
  } catch (error) {
    console.error('获取评论列表失败', error)
    commentList.value = []
    return []
  }
}

// 点赞/取消点赞
const handleToggleLike = async () => {
  // 验证动态ID
  if (!momentId.value) {
    console.error('点赞失败：动态ID为空')
    uni.showToast({
      title: '操作失败，请重试',
      icon: 'none'
    })
    return
  }

  // 先更新前端状态，给用户即时反馈
  const originalState = hasLiked.value
  hasLiked.value = !hasLiked.value
  
  // 更新动态详情中的点赞数
  if (momentDetail.value) {
    if (hasLiked.value) {
      momentDetail.value.likeCount = (momentDetail.value.likeCount || 0) + 1
    } else {
      momentDetail.value.likeCount = Math.max(0, (momentDetail.value.likeCount || 0) - 1)
    }
  }
  
  try {
    console.log('点赞/取消点赞动态:', momentId.value)
    await toggleLikeMoment(momentId.value)
    
    console.log('点赞状态更新为:', hasLiked.value)
    
    // 显示提示信息
    uni.showToast({
      title: hasLiked.value ? '已点赞' : '已取消点赞',
      icon: 'none'
    })
    
    // 更新点赞列表
    await fetchLikeList()
  } catch (error) {
    console.error('点赞操作失败', error)
    
    // 还原点赞状态
    hasLiked.value = originalState
    
    // 还原点赞数
    if (momentDetail.value) {
      if (originalState) {
        momentDetail.value.likeCount = (momentDetail.value.likeCount || 0) + 1
      } else {
        momentDetail.value.likeCount = Math.max(0, (momentDetail.value.likeCount || 0) - 1)
      }
    }
    
    let errorMsg = '操作失败，请重试'
    if (error && error.message) {
      if (error.message.includes('权限')) {
        errorMsg = '您没有权限操作该动态'
      } else if (error.message.includes('不存在')) {
        errorMsg = '该动态已不存在'
      }
    }
    
    uni.showToast({
      title: errorMsg,
      icon: 'none'
    })
  }
}

// 提交评论
const handleSubmitComment = async () => {
  // 验证评论内容
  if (!commentContent.value || !commentContent.value.trim()) {
    uni.showToast({
      title: '评论内容不能为空',
      icon: 'none'
    })
    return
  }
  
  // 验证动态ID
  if (!momentId.value) {
    console.error('提交评论失败：动态ID为空')
    uni.showToast({
      title: '操作失败，请重试',
      icon: 'none'
    })
    return
  }
  
  // 防止重复提交
  if (isSubmittingComment.value) {
    return
  }
  
  isSubmittingComment.value = true
  const commentText = commentContent.value.trim()
  
  try {
    console.log('提交评论，内容:', commentText)
    await commentMoment(momentId.value, commentText)
    
    // 清空评论框
    commentContent.value = ''
    
    // 更新评论列表
    await fetchCommentList()
    
    // 更新动态详情中的评论数
    if (momentDetail.value) {
      momentDetail.value.commentCount = (momentDetail.value.commentCount || 0) + 1
    }
    
    // 自动切换到评论选项卡
    switchTab('comment')
    
    // 提示成功
    uni.showToast({
      title: '评论成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('提交评论失败', error)
    
    // 根据错误类型提供更详细的错误信息
    let errorMsg = '评论失败，请重试'
    if (error && error.message) {
      if (error.message.includes('权限')) {
        errorMsg = '您没有权限评论该动态'
      } else if (error.message.includes('不存在')) {
        errorMsg = '该动态已不存在'
      }
    }
    
    uni.showToast({
      title: errorMsg,
      icon: 'none'
    })
  } finally {
    isSubmittingComment.value = false
  }
}

// 删除评论
const handleDeleteComment = async (commentId) => {
  if (!commentId) {
    console.error('删除评论失败：评论ID为空')
    return
  }
  
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这条评论吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteComment(commentId)
          
          // 更新评论列表
          await fetchCommentList()
          
          // 更新动态详情中的评论数
          if (momentDetail.value) {
            momentDetail.value.commentCount = Math.max(0, (momentDetail.value.commentCount || 1) - 1)
          }
          
          uni.showToast({
            title: '删除成功',
            icon: 'success'
          })
        } catch (error) {
          console.error('删除评论失败', error)
          
          let errorMsg = '删除失败，请重试'
          if (error && error.message) {
            if (error.message.includes('权限')) {
              errorMsg = '您没有权限删除该评论'
            } else if (error.message.includes('不存在')) {
              errorMsg = '该评论已不存在'
            }
          }
          
          uni.showToast({
            title: errorMsg,
            icon: 'none'
          })
        }
      }
    }
  })
}

// 删除动态
const handleDeleteMoment = () => {
  if (!momentId.value) {
    console.error('删除动态失败：动态ID为空')
    return
  }
  
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这条动态吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await deleteMoment(momentId.value)
          
          uni.showToast({
            title: '删除成功',
            icon: 'success'
          })
          
          // 延迟返回上一页
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        } catch (error) {
          console.error('删除动态失败', error)
          
          let errorMsg = '删除失败，请重试'
          if (error && error.message) {
            if (error.message.includes('权限')) {
              errorMsg = '您没有权限删除该动态'
            } else if (error.message.includes('不存在')) {
              errorMsg = '该动态已不存在'
            }
          }
          
          uni.showToast({
            title: errorMsg,
            icon: 'none'
          })
        }
      }
    }
  })
}

// 预览图片
const previewImage = (images, index) => {
  if (!images || !Array.isArray(images) || images.length === 0) {
    console.warn('预览图片失败：图片列表为空或无效')
    return
  }
  
  try {
    // 确保所有URL都有效
    const urls = images.filter(Boolean).map(img => getFullImageUrl(img))
    
    if (urls.length === 0) {
      console.warn('预览图片失败：处理后的图片URL列表为空')
      return
    }
    
    // 确保索引有效
    const validIndex = (index >= 0 && index < urls.length) ? index : 0
    
    console.log('预览图片，当前索引:', validIndex, '图片列表:', urls)
    
    uni.previewImage({
      current: urls[validIndex],
      urls,
      success: () => {
        console.log('图片预览成功')
      },
      fail: (err) => {
        console.error('图片预览失败', err)
        uni.showToast({
          title: '图片预览失败',
          icon: 'none'
        })
      }
    })
  } catch (error) {
    console.error('图片预览出错', error)
    uni.showToast({
      title: '图片预览出错',
      icon: 'none'
    })
  }
}

// 分享动态
const shareMoment = () => {
  if (!momentDetail.value || !momentDetail.value.moment) {
    uni.showToast({
      title: '无法分享该动态',
      icon: 'none'
    })
    return
  }
  
  // 准备要分享的内容
  let shareContent = momentDetail.value.moment.content || ''
  if (shareContent.length > 50) {
    shareContent = shareContent.substring(0, 50) + '...'
  }
  
  // 准备分享标题
  const shareTitle = `来自${momentDetail.value.user?.nickname || momentDetail.value.user?.username || '用户'}的动态`
  
  // 分享图片（如果有）
  const shareImageUrl = momentDetail.value.imageUrls && momentDetail.value.imageUrls.length > 0 
    ? getFullImageUrl(momentDetail.value.imageUrls[0]) 
    : ''
  
  // 分享链接（如果是分享到微信等平台）
  const path = `/pages/moments/detail?id=${momentId.value}`
  
  // 检查当前环境支持哪些分享方式
  uni.getProvider({
    service: 'share',
    success: (res) => {
      console.log('支持的分享服务提供商:', res.provider)
      
      if (res.provider && res.provider.length > 0) {
        // 使用uni分享API
        uni.share({
          provider: res.provider[0],
          type: 0, // 图文分享
          title: shareTitle,
          scene: 'WXSceneSession', // 分享到聊天界面
          summary: shareContent,
          imageUrl: shareImageUrl,
          href: path,
          success: () => {
            console.log('分享成功')
            uni.showToast({
              title: '分享成功',
              icon: 'success'
            })
          },
          fail: (err) => {
            console.error('分享失败', err)
            handleShareFallback(path)
          }
        })
      } else {
        handleShareFallback(path)
      }
    },
    fail: () => {
      handleShareFallback(path)
    }
  })
}

// 分享失败的后备方案
const handleShareFallback = (path) => {
  // 如果当前环境不支持分享，提供备选方案
  uni.showModal({
    title: '分享提示',
    content: '当前环境不支持直接分享，是否复制动态链接？',
    success: (res) => {
      if (res.confirm) {
        // 构建完整分享URL
        let shareUrl = path
        
        if (typeof window !== 'undefined' && window.location) {
          // 在浏览器环境中，构建完整URL
          const origin = window.location.origin
          const appPath = window.location.pathname.split('/').slice(0, -2).join('/')
          shareUrl = `${origin}${appPath}/#${path}`
        }
        
        uni.setClipboardData({
          data: shareUrl,
          success: () => {
            uni.showToast({
              title: '链接已复制',
              icon: 'success'
            })
          }
        })
      }
    }
  })
}

// 下拉刷新处理
const handleRefresh = async () => {
  console.log('刷新动态详情页')
  isLoading.value = true
  
  try {
    await Promise.all([
      fetchMomentDetail(),
      fetchLikeList(),
      fetchCommentList()
    ])
    
    uni.showToast({
      title: '刷新成功',
      icon: 'success',
      duration: 1000
    })
  } catch (error) {
    console.error('刷新数据失败', error)
    uni.showToast({
      title: '刷新失败',
      icon: 'none'
    })
  } finally {
    isLoading.value = false
    // 停止下拉刷新动画
    uni.stopPullDownRefresh()
  }
}

// 页面级别的下拉刷新生命周期函数（不要使用全局的uni.onPullDownRefresh）
function onPullDownRefresh() {
  console.log('执行下拉刷新')
  if (momentId.value) {
    loadMomentData()
  } else {
    uni.stopPullDownRefresh()
  }
}

// 页面加载参数处理函数
const handlePageLoad = (options) => {
  console.log('页面加载参数:', options)
  
  if (options && (options.id || options.momentId)) {
    momentId.value = options.id || options.momentId
    console.log('成功获取动态ID:', momentId.value)
    
    // 获取数据
    loadMomentData()
    return true
  } else {
    console.error('无法从options中获取动态ID:', options)
    handleMissingId()
    return false
  }
}

// 统一加载数据的方法
const loadMomentData = () => {
  if (!momentId.value) {
    console.error('动态ID为空，无法加载数据')
    handleMissingId()
    return
  }
  
  console.log('准备加载动态数据，ID:', momentId.value)
  isLoading.value = true
  isLoadFailed.value = false
  errorMessage.value = ''
  
  // 同步执行所有请求，确保数据完整性
  Promise.all([
    fetchMomentDetail().catch(error => {
      console.error('获取动态详情失败:', error)
      throw error // 继续向上抛出错误
    }),
    fetchLikeList().catch(error => {
      console.error('获取点赞列表失败:', error)
      // 不阻止整体流程
      return []
    }),
    fetchCommentList().catch(error => {
      console.error('获取评论列表失败:', error)
      // 不阻止整体流程
      return []
    })
  ]).catch(error => {
    console.error('加载数据失败:', error)
    isLoadFailed.value = true
    errorMessage.value = error?.message || '加载数据失败，请稍后重试'
  }).finally(() => {
    isLoading.value = false
    // 停止下拉刷新动画（如果有）
    uni.stopPullDownRefresh()
  })
}

// uniapp页面生命周期方法:onLoad
function onLoad(options) {
  console.log('页面onLoad, 参数:', options)
  // 直接处理onLoad中的参数
  handlePageLoad(options)
}

// 页面加载时获取数据
onMounted(() => {
  console.log('页面onMounted')
  
  // 如果动态ID已经存在，说明onLoad已经处理过了
  if (momentId.value) {
    console.log('已存在动态ID，无需再次获取:', momentId.value)
    return
  }
  
  // 尝试通过多种方式获取页面参数
  try {
    // 1. 通过getCurrentPages获取
    const pages = getCurrentPages()
    if (pages && pages.length > 0) {
      const page = pages[pages.length - 1]
      if (page && page.options) {
        console.log('从getCurrentPages获取参数:', page.options)
        return handlePageLoad(page.options)
      }
      
      // 2. 通过Vue路由方式
      if (page && page.$route && page.$route.query) {
        console.log('从Vue $route获取参数:', page.$route.query)
        return handlePageLoad(page.$route.query)
      }
    }
    
    // 3. 尝试从URL获取
    if (typeof window !== 'undefined' && window.location && window.location.href) {
      try {
        const url = new URL(window.location.href)
        const id = url.searchParams.get('id') || url.searchParams.get('momentId')
        if (id) {
          console.log('从URL获取参数:', { id })
          return handlePageLoad({ id })
        }
        
        // 尝试从路径中获取
        const pathMatch = window.location.href.match(/\/detail\/([^\/\?]+)/)
        if (pathMatch && pathMatch[1]) {
          console.log('从URL路径获取参数:', { id: pathMatch[1] })
          return handlePageLoad({ id: pathMatch[1] })
        }
      } catch (err) {
        console.warn('尝试从URL获取参数失败:', err)
      }
    }
    
    // 4. 从本地存储获取 (最后的备选方案)
    try {
      const savedId = uni.getStorageSync('current_moment_id')
      if (savedId) {
        console.log('从本地存储获取到动态ID:', savedId)
        return handlePageLoad({ id: savedId })
      }
    } catch (err) {
      console.error('从本地存储获取动态ID失败:', err)
    }
    
    console.error('通过所有方法都无法获取页面参数')
    handleMissingId()
  } catch (error) {
    console.error('获取页面参数时发生错误:', error)
    handleMissingId()
  }
})

// 处理缺少ID的情况
const handleMissingId = () => {
  isLoadFailed.value = true
  errorMessage.value = '无法获取动态信息'
  
  uni.showToast({
    title: '无法获取动态信息',
    icon: 'none'
  })
}

// 在代码结尾处导出onPullDownRefresh方法
defineExpose({
  onPullDownRefresh,
  onLoad
})
</script>

<template>
  <view class="detail-container">
    <!-- 自定义导航栏 -->
    <view class="navbar safe-area-top">
      <view class="nav-left" @tap="handleBack">
        <text class="fa-icon">&#xf053;</text>
      </view>
      <view class="nav-title">动态详情</view>
      <view class="nav-right">
        <text class="fa-icon" v-if="momentDetail && !isLoadFailed" @tap="shareMoment">&#xf064;</text>
        <text class="fa-icon" style="margin-left: 20rpx;" v-if="isOwnMoment" @tap="showActionMenu">&#xf142;</text>
      </view>
    </view>
    
    <!-- 加载中状态 -->
    <view class="loading-container" v-if="isLoading">
      <text class="fa-icon loading-icon spin">&#xf110;</text>
      <text>加载中...</text>
    </view>

    <!-- 加载失败状态 -->
    <view class="error-container" v-else-if="isLoadFailed">
      <text class="fa-icon error-icon">&#xf071;</text>
      <text class="error-text">{{ errorMessage || '加载失败' }}</text>
      <button class="retry-button" @tap="loadMomentData">重新加载</button>
      <button class="back-button" @tap="handleBack">返回</button>
    </view>

    <!-- 未找到动态 -->
    <view class="not-found" v-else-if="!momentDetail">
      <text class="fa-icon error-icon">&#xf00d;</text>
      <text>未找到动态或已被删除</text>
      <button class="back-button" @tap="handleBack">返回</button>
    </view>
    
    <!-- 动态内容 -->
    <view class="content-wrapper" v-else>
      <!-- 动态信息卡片 -->
      <view class="moment-card">
        <view class="moment-header">
          <image 
            class="avatar" 
            :src="getFullImageUrl(momentDetail.user?.avatarUrl || '/static/default-avatar.png')"
            mode="aspectFill"
            @tap="navigateToUserProfile(momentDetail.user?.id)"
          ></image>
          <view class="user-info">
            <view class="username">{{ momentDetail.user?.nickname || momentDetail.user?.username || '用户' }}</view>
            <view class="publish-time">
              {{ formatTime(momentDetail.moment?.createdAt) }}
              <text class="visibility-badge" v-if="momentDetail.moment?.visibility">
                {{ momentDetail.moment?.visibility === 'FRIENDS' ? '朋友可见' : momentDetail.moment?.visibility === 'PRIVATE' ? '仅自己可见' : '公开' }}
              </text>
            </view>
          </view>
        </view>
        
        <view class="moment-content">{{ momentDetail.moment?.content }}</view>
        
        <view class="image-grid" v-if="momentDetail.imageUrls && momentDetail.imageUrls.length > 0">
          <image 
            v-for="(img, index) in momentDetail.imageUrls" 
            :key="index"
            :src="getFullImageUrl(img)"
            :class="['moment-image', `grid-${getCssGridClass(momentDetail.imageUrls.length)}`]"
            mode="aspectFill"
            @tap="previewImage(momentDetail.imageUrls, index)"
          ></image>
        </view>
        
        <view class="interaction-stats">
          <view class="stat-item">
            <text class="fa-icon">&#xf075;</text>
            <text>{{ momentDetail.commentCount || 0 }} 条评论</text>
          </view>
          <view class="stat-item">
            <text class="fa-icon" :class="{ 'liked': hasLiked }">{{ hasLiked ? '&#xf004;' : '&#xf08a;' }}</text>
            <text>{{ momentDetail.likeCount || 0 }} 次点赞</text>
          </view>
        </view>
      </view>
      
      <!-- 标签页 -->
      <view class="action-tabs">
        <view 
          class="tab-item" 
          :class="{ active: activeTab === 'comment' }"
          @tap="switchTab('comment')"
        >
          <text class="tab-icon">&#xf075;</text>
          <text>评论</text>
        </view>
        <view 
          class="tab-item" 
          :class="{ active: activeTab === 'like' }"
          @tap="switchTab('like')"
        >
          <text class="tab-icon">{{ hasLiked ? '&#xf004;' : '&#xf08a;' }}</text>
          <text>点赞</text>
        </view>
      </view>
      
      <!-- 标签页内容 -->
      <view class="tab-content">
        <!-- 评论列表 -->
        <view class="comment-list" v-if="activeTab === 'comment'">
          <view class="empty-tip" v-if="commentList.length === 0">
            暂无评论，快来抢沙发吧！
          </view>
          <view 
            class="comment-item" 
            v-for="(comment, index) in commentList" 
            :key="comment.comment?.id || index"
          >
            <image 
              class="user-avatar" 
              :src="getFullImageUrl(comment.user?.avatarUrl || '/static/default-avatar.png')"
              mode="aspectFill"
              @tap="navigateToUserProfile(comment.user?.id)"
            ></image>
            <view class="comment-content">
              <view class="comment-header">
                <view class="user-nickname">{{ comment.user?.nickname || comment.user?.username || '用户' }}</view>
                <view class="comment-time">{{ formatTime(comment.comment?.createdAt) }}</view>
              </view>
              <view class="comment-text">{{ comment.comment?.content }}</view>
            </view>
            <view class="delete-btn" v-if="canDeleteComment(comment)" @tap.stop="promptDeleteComment(comment.comment?.id)">
              删除
            </view>
          </view>
        </view>
        
        <!-- 点赞列表 -->
        <view class="like-list" v-else>
          <view class="empty-tip" v-if="likeList.length === 0">
            暂无点赞，成为第一个点赞的人吧~
          </view>
          <view 
            class="like-item" 
            v-for="(user, index) in likeList" 
            :key="user.id || index"
            @tap="navigateToUserProfile(user.id)"
          >
            <image 
              class="user-avatar" 
              :src="getFullImageUrl(user.avatarUrl || '/static/default-avatar.png')"
              mode="aspectFill"
            ></image>
            <view class="user-nickname">{{ user.nickname || user.username || '用户' }}</view>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 底部评论栏 -->
    <view class="bottom-action-bar" v-if="momentDetail && !isLoadFailed">
      <view 
        class="like-btn" 
        :class="{ 'liked': hasLiked }"
        @tap="handleToggleLike"
      >
        <text class="action-icon">
          <i :class="hasLiked ? 'fas fa-thumbs-up liked' : 'far fa-thumbs-up'"></i>
        </text>
      </view>
      <input 
        class="comment-input" 
        v-model="commentContent" 
        placeholder="写评论..." 
        :disabled="isSubmittingComment"
        confirm-type="send"
        @confirm="handleSubmitComment"
      />
      <button 
        class="submit-btn" 
        :class="{ 'disabled': !commentContent || !commentContent.trim() || isSubmittingComment }"
        :disabled="!commentContent || !commentContent.trim() || isSubmittingComment"
        @tap="handleSubmitComment"
      >发送</button>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.detail-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding-top: calc(var(--status-bar-height) + 10rpx); 
  padding-bottom: calc(100rpx + env(safe-area-inset-bottom)); /* 确保内容不被底部输入栏遮挡 */
  box-sizing: border-box;
}

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 90rpx;
  background-color: #ffffff;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
  padding: 0 30rpx;
  position: relative;
  z-index: 10;
}

.nav-left, .nav-right {
  width: 80rpx;
  height: 100%;
  display: flex;
  align-items: center;
}

.nav-title {
  flex: 1;
  text-align: center;
  font-size: 32rpx;
  color: #333;
  font-weight: 500;
}

.fa-icon {
  font-size: 40rpx;
  color: #666;
}

.loading-container, .not-found, .error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
}

.loading-icon {
  font-size: 48rpx;
  color: #a691ff;
  margin-bottom: 20rpx;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.content-wrapper {
  padding: 20rpx;
  padding-bottom: calc(100rpx + env(safe-area-inset-bottom)); /* 确保内容不被底部输入栏遮挡 */
}

.moment-card {
  background-color: #fff;
  border-radius: 12rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.03);
}

.moment-header {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}

.avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  margin-right: 20rpx;
  background-color: #f5f5f5;
}

.user-info {
  flex: 1;
}

.username {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.publish-time {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
  display: flex;
  align-items: center;
}

.visibility-badge {
  font-size: 24rpx;
  color: #a691ff;
  margin-left: 20rpx;
  background-color: rgba(166, 145, 255, 0.1);
  padding: 4rpx 10rpx;
  border-radius: 12rpx;
}

.moment-content {
  font-size: 30rpx;
  color: #333;
  line-height: 1.6;
  margin-bottom: 20rpx;
  white-space: pre-wrap;
  word-break: break-all;
}

.image-grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -5rpx 20rpx;
}

.moment-image {
  margin: 5rpx;
  border-radius: 8rpx;
  background-color: #f5f5f5;
  overflow: hidden;
}

.grid-1 {
  width: 450rpx;
  height: 450rpx;
}

.grid-2 {
  width: 320rpx;
  height: 320rpx;
}

.grid-3 {
  width: 210rpx;
  height: 210rpx;
}

.interaction-stats {
  display: flex;
  padding-top: 20rpx;
  border-top: 1rpx solid #f0f0f0;
}

.stat-item {
  margin-right: 30rpx;
  font-size: 24rpx;
  color: #666;
  display: flex;
  align-items: center;
}

.stat-item .fa-icon {
  font-size: 35rpx;
  margin-right: 8rpx;
}

.stat-item .fa-icon.liked {
  color: #ff6b6b;
}

.action-tabs {
  display: flex;
  background-color: #fff;
  margin-bottom: 20rpx;
  border-radius: 12rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.03);
}

.tab-item {
  flex: 1;
  text-align: center;
  padding: 20rpx 0;
  font-size: 28rpx;
  color: #666;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.tab-icon {
  font-size: 32rpx;
  margin-bottom: 6rpx;
}

.tab-item.active {
  color: #a691ff;
  font-weight: 500;
}

.tab-item.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 60rpx;
  height: 4rpx;
  background-color: #a691ff;
  border-radius: 2rpx;
}

.tab-content {
  background-color: #fff;
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: calc(20rpx + env(safe-area-inset-bottom)); /* 增加下方间距，确保内容在输入栏之上 */
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.03);
  min-height: 200rpx;
}

.like-list, .comment-list {
  max-height: 800rpx;
  overflow-y: auto;
  padding-bottom: 30rpx; /* 列表底部增加内边距 */
}

.like-item {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.like-item:last-child {
  border-bottom: none;
}

.user-avatar {
  width: 70rpx;
  height: 70rpx;
  border-radius: 50%;
  margin-right: 20rpx;
  background-color: #f5f5f5;
}

.user-nickname {
  font-size: 28rpx;
  color: #333;
}

.comment-item {
  display: flex;
  align-items: flex-start;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  position: relative;
}

.comment-item:last-child {
  border-bottom: none;
}

.comment-content {
  flex: 1;
  min-width: 0;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8rpx;
}

.comment-time {
  font-size: 24rpx;
  color: #999;
}

.comment-text {
  font-size: 28rpx;
  color: #333;
  line-height: 1.5;
  word-break: break-all;
}

.delete-btn {
  padding: 10rpx;
  color: #999;
  font-size: 24rpx;
}

.delete-btn:active {
  color: #ff6b6b;
}

.empty-tip {
  padding: 40rpx 0;
  text-align: center;
  color: #999;
  font-size: 28rpx;
}

.bottom-action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  padding: 15rpx 20rpx;
  padding-bottom: calc(15rpx + env(safe-area-inset-bottom)); /* 兼容底部安全区域 */
  background-color: #fff;
  z-index: 99; /* 提高层级确保不被遮挡 */
  border-top: 1rpx solid #f0f0f0;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.like-btn {
  width: 60rpx;
  height: 60rpx;
  min-width: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid #eee;
  border-radius: 50%;
  margin-right: 20rpx;
  transition: all 0.2s;
}

.like-btn:active {
  transform: scale(0.95);
  opacity: 0.9;
}

.like-btn.liked {
  color: #3d8af7; /* 与动态列表页保持一致的颜色 */
  border-color: #e6f0ff;
  background-color: #e6f0ff;
}

.like-btn .action-icon {
  font-size: 32rpx;
  color: #666;
}

.like-btn .action-icon i {
  transform: scale(1.1);
}

.like-btn .action-icon i.liked {
  color: #3d8af7;
}

.comment-input {
  flex: 1;
  height: 70rpx;
  background-color: #f5f5f5;
  border-radius: 25rpx;
  padding: 0 30rpx;
  font-size: 28rpx;
}

.submit-btn {
  min-width: 100rpx;
  height: 70rpx;
  line-height: 70rpx;
  background-color: #a691ff;
  color: #fff;
  font-size: 28rpx;
  border-radius: 25rpx;
  margin-left: 20rpx;
  border: none;
  transition: all 0.2s;
  padding: 0 25rpx;
}

.submit-btn:active {
  transform: scale(0.95);
  opacity: 0.9;
}

.submit-btn.disabled {
  background-color: #d0d0d0;
}

.error-icon {
  font-size: 48rpx;
  color: #ff6b6b;
  margin-bottom: 20rpx;
}

.error-text {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 30rpx;
  text-align: center;
  padding: 0 40rpx;
}

.retry-button, .back-button {
  margin-top: 20rpx;
  padding: 10rpx 30rpx;
  background-color: #a691ff;
  color: #fff;
  font-size: 28rpx;
  border-radius: 8rpx;
  border: none;
}
</style> 
