<script setup>
import { ref, onMounted, onUnmounted, reactive } from 'vue'
import { useUserStore } from '@/pinia/user'
import { getTokenFromStorage } from '@/utils/auth'
import { getMomentList, toggleLikeMoment, getMomentComments, commentMoment } from '@/api/moment'
import CustomTabBar from '@/components/CustomTabBar.vue'

const userStore = useUserStore()
const isLoading = ref(true)
const isLoggedIn = ref(true)
const momentList = ref([])
const lastMomentId = ref(null)
const hasMore = ref(true)
const tabBar = ref(null)
const activeFilterTab = ref('public') // 修改: 默认显示公开动态，三个选项: public/friends/mine

// 检查登录状态
const checkLoginStatus = () => {
  const hasToken = !!getTokenFromStorage()
  isLoggedIn.value = hasToken
  return hasToken
}

// 切换筛选标签
const switchFilterTab = (tab) => {
  if (activeFilterTab.value === tab) return
  
  activeFilterTab.value = tab
  // 切换标签后重新加载数据
  getMoments()
}

// 获取动态列表
const getMoments = async (loadMore = false) => {
  try {
    if (!loadMore) {
      isLoading.value = true
      lastMomentId.value = null
      momentList.value = [] // 重置列表
    }
    
    // 检查是否登录
    if (!checkLoginStatus()) {
      console.log('用户未登录，无法获取动态列表')
      isLoading.value = false
      return
    }
    
    // 获取动态 - 修改为三种不同类型的请求
    const lastId = loadMore ? lastMomentId.value : null
    
    // 根据当前选中的标签决定请求参数
    let onlyMine = false
    let visibilityType = null
    
    if (activeFilterTab.value === 'mine') {
      // 仅我的动态
      onlyMine = true
    } else if (activeFilterTab.value === 'friends') {
      // 好友动态
      visibilityType = 'friends'
    } else {
      // 公开动态
      visibilityType = 'public'
    }
    
    console.log('请求参数:', { lastId, onlyMine, visibilityType });
    
    // 获取动态列表，增加visibilityType参数
    const response = await getMomentList(lastId, 10, onlyMine, visibilityType);
    
    // 验证响应数据
    console.log('获取动态列表响应:', response)
    if (!response || !Array.isArray(response)) {
      console.error('获取动态列表返回的数据格式不正确', response)
      uni.showToast({
        title: '获取数据格式不正确',
        icon: 'none'
      })
      return
    }
    
    // 处理响应
    if (loadMore) {
      if (response.length > 0) {
        // 确保数据有正确结构
        const validMoments = response.filter(item => item && item.moment && item.moment.id)
        
        // 加载更多时追加数据
        momentList.value = [...momentList.value, ...validMoments]
        
        // 更新最后一条动态ID
        if (validMoments.length > 0) {
          const lastMoment = validMoments[validMoments.length - 1].moment
          lastMomentId.value = lastMoment.id
        }
      } else {
        // 没有更多数据
        hasMore.value = false
      }
    } else {
      // 确保数据有正确结构
      const validMoments = response.filter(item => item && item.moment && item.moment.id)
      
      // 首次加载直接替换数据
      momentList.value = validMoments
      
      if (validMoments.length > 0) {
        const lastMoment = validMoments[validMoments.length - 1].moment
        lastMomentId.value = lastMoment.id
        hasMore.value = true
      } else {
        hasMore.value = false
      }
    }
    
    console.log('获取动态列表成功', momentList.value)
    
    // 打印第一个动态的详细结构，方便调试
    if (momentList.value && momentList.value.length > 0) {
      console.log('动态示例详细结构:', JSON.stringify(momentList.value[0], null, 2))
    }
  } catch (error) {
    console.error('获取动态列表失败:', error)
    
    // 详细记录错误信息
    console.error('错误详情:', {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      data: error.data
    })
    
    // 如果不是401错误，显示提示
    if (error.code !== 401) {
      uni.showToast({
        title: '获取动态列表失败，请下拉刷新重试',
        icon: 'none'
      })
    }
  } finally {
    isLoading.value = false
    uni.stopPullDownRefresh()
  }
}

// 加载更多
const loadMore = () => {
  if (hasMore.value && !isLoading.value) {
    getMoments(true)
  }
}

// 发布动态
const publishMoment = () => {
  if (!checkLoginStatus()) {
    uni.showToast({
      title: '请先登录',
      icon: 'none'
    })
    return
  }
  
  // 跳转到发布动态页面
  uni.navigateTo({
    url: '/pages/moments/publish'
  })
}

// 查看动态详情
const viewMomentDetail = (momentId) => {
  if (!momentId) {
    console.error('动态ID为空，无法查看详情')
    uni.showToast({
      title: '无法查看详情',
      icon: 'none'
    })
    return
  }
  
  console.log('查看动态详情，ID:', momentId)
  
  // 保存到本地存储，作为备用方案
  try {
    uni.setStorageSync('current_moment_id', momentId)
    console.log('已保存动态ID到本地存储')
  } catch (err) {
    console.error('保存动态ID失败:', err)
  }
  
  // 跳转到详情页
  uni.navigateTo({
    url: `/pages/moments/detail?id=${momentId}`,
    success: () => {
      console.log('跳转到动态详情页成功')
    },
    fail: (err) => {
      console.error('跳转动态详情页失败:', err)
      uni.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      })
    }
  })
}

// 点赞/取消点赞处理函数 - 使用新的likeMoment函数替换
const handleToggleLike = async (momentId, index) => {
  console.log('点赞参数 - momentId:', momentId, 'index:', index);
  console.log('动态数据:', momentList.value[index]);
  
  if (!momentId) {
    console.error('动态ID为空，无法点赞');
    return;
  }
  
  const moment = momentList.value[index];
  if (moment && moment.moment) {
    console.log('找到动态，ID:', moment.moment.id);
    likeMoment(moment);
  } else {
    console.error('找不到动态或结构不正确，索引:', index);
  }
};

// 预览图片
const previewImage = (current, urls) => {
  uni.previewImage({
    current,
    urls
  })
}

// 分享动态
const shareMoment = (item) => {
  if (!item || !item.moment) {
    uni.showToast({
      title: '无法分享该动态',
      icon: 'none'
    })
    return
  }
  
  // 准备要分享的内容
  let shareContent = item.moment.content || ''
  if (shareContent.length > 50) {
    shareContent = shareContent.substring(0, 50) + '...'
  }
  
  // 准备分享标题
  const shareTitle = `来自${item.user?.nickname || item.user?.username || '用户'}的动态`
  
  // 分享图片（如果有）
  const shareImageUrl = item.imageUrls && item.imageUrls.length > 0 ? item.imageUrls[0] : ''
  
  // 分享链接（如果是分享到微信等平台）
  const path = `/pages/moments/detail?id=${item.moment.id}`
  
  // 使用uni分享API
  uni.share({
    provider: 'weixin', // 指定分享服务提供商
    type: 0, // 图文分享
    title: shareTitle,
    scene: 'WXSceneSession', // 分享到聊天界面
    summary: shareContent,
    imageUrl: shareImageUrl,
    href: path,
    success: () => {
      console.log('分享成功')
    },
    fail: (err) => {
      console.error('分享失败', err)
      // 如果当前环境不支持分享，提供备选方案
      uni.showModal({
        title: '分享提示',
        content: '当前环境不支持直接分享，是否复制动态链接？',
        success: (res) => {
          if (res.confirm) {
            const shareUrl = `${window.location.origin}/#${path}`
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
  })
}

// 页面加载时获取动态列表
onMounted(() => {
  getMoments()
})

// 页面卸载时清理资源
onUnmounted(() => {
  // 清理资源
})

// 定义页面生命周期钩子
defineExpose({
  onPullDownRefresh() {
    getMoments()
  },
  onShow() {
    // 页面显示时刷新数据
    if (checkLoginStatus()) {
      getMoments()
    }
  },
  onReachBottom() {
    loadMore()
  }
})

// 时间格式化函数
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

// 点赞或取消点赞
const likeMoment = async (moment) => {
  try {
    if (!moment || !moment.moment || !moment.moment.id) {
      console.error('动态数据不完整，无法进行点赞操作', moment);
      uni.showToast({
        title: '操作失败，数据不完整',
        icon: 'none'
      });
      return;
    }
    
    const momentId = moment.moment.id;
    console.log('点赞动态ID:', momentId);
    
    // 先更新前端状态，给用户即时反馈
    const originalIsLiked = moment.isLiked;
    moment.isLiked = !moment.isLiked;
    if (moment.isLiked) {
      moment.likeCount = (moment.likeCount || 0) + 1;
    } else {
      moment.likeCount = Math.max((moment.likeCount || 1) - 1, 0);
    }
    
    try {
      const response = await toggleLikeMoment(momentId);
      console.log('点赞状态更新成功:', response);
    } catch (error) {
      // 如果请求失败，恢复原状态
      console.error('点赞请求失败，恢复原状态:', error);
      moment.isLiked = originalIsLiked;
      if (originalIsLiked) {
        moment.likeCount = (moment.likeCount || 2) - 1;
      } else {
        moment.likeCount = (moment.likeCount || 0) + 1;
      }
      
      throw error; // 再次抛出错误供外层处理
    }
  } catch (error) {
    console.error('点赞操作失败', error);
    uni.showToast({
      title: '点赞失败，请重试',
      icon: 'none'
    });
  }
};

// 评论相关变量
const commentBoxVisible = ref(false);
const currentCommentMoment = ref(null);
const commentBoxInput = ref('');
const commentBoxList = ref([]);
const isLoadingCommentList = ref(false);
const isTyping = ref(false); // 添加正在输入状态变量

// 显示评论框
const showCommentBox = async (moment) => {
  if (!moment || !moment.moment || !moment.moment.id) {
    console.error('动态数据不完整，无法显示评论', moment);
    uni.showToast({
      title: '操作失败，数据不完整',
      icon: 'none'
    });
    return;
  }
  
  // 设置当前评论的动态
  currentCommentMoment.value = moment;
  commentBoxInput.value = '';
  commentBoxVisible.value = true;
  
  // 加载评论列表
  await fetchCommentList(moment.moment.id);
};

// 获取评论列表
const fetchCommentList = async (momentId) => {
  if (!momentId) {
    console.error('动态ID为空，无法加载评论');
    return;
  }
  
  isLoadingCommentList.value = true;
  try {
    console.log('加载评论列表，动态ID:', momentId);
    const result = await getMomentComments(momentId);
    commentBoxList.value = result || [];
  } catch (error) {
    console.error('获取评论列表失败', error);
    uni.showToast({
      title: '获取评论失败',
      icon: 'none'
    });
  } finally {
    isLoadingCommentList.value = false;
  }
};

// 提交评论
const submitCommentBoxComment = async () => {
  if (!commentBoxInput.value.trim()) {
    uni.showToast({
      title: '评论内容不能为空',
      icon: 'none'
    });
    return;
  }
  
  if (!currentCommentMoment.value || !currentCommentMoment.value.moment || !currentCommentMoment.value.moment.id) {
    console.error('当前动态数据不完整，无法评论', currentCommentMoment.value);
    uni.showToast({
      title: '操作失败，请重试',
      icon: 'none'
    });
    return;
  }
  
  try {
    const momentId = currentCommentMoment.value.moment.id;
    console.log('提交评论，动态ID:', momentId);
    
    await commentMoment(momentId, commentBoxInput.value);
    
    // 清空评论框
    commentBoxInput.value = '';
    
    // 更新评论列表
    await fetchCommentList(momentId);
    
    // 更新评论数
    currentCommentMoment.value.commentCount = (currentCommentMoment.value.commentCount || 0) + 1;
    
    uni.showToast({
      title: '评论成功',
      icon: 'success'
    });
  } catch (error) {
    console.error('评论失败', error);
    uni.showToast({
      title: '评论失败，请重试',
      icon: 'none'
    });
  }
};

// 关闭评论框
const closeCommentBox = () => {
  commentBoxVisible.value = false;
  setTimeout(() => {
    currentCommentMoment.value = null;
    commentBoxList.value = [];
  }, 300);
};

// 添加列表项下方评论框相关功能
const listCommentContent = ref('');
const currentListMoment = ref(null);

// 选择要评论的动态
const selectMomentToComment = (moment) => {
  currentListMoment.value = moment;
  listCommentContent.value = '';
  uni.showToast({
    title: '请在底部输入评论',
    icon: 'none'
  });
  // 滚动到页面底部
  setTimeout(() => {
    uni.pageScrollTo({
      scrollTop: 9999,
      duration: 300
    });
  }, 100);
};

// 提交列表下方的评论
const submitListComment = async () => {
  if (!listCommentContent.value.trim()) {
    uni.showToast({
      title: '评论内容不能为空',
      icon: 'none'
    });
    return;
  }
  
  if (!currentListMoment.value || !currentListMoment.value.moment || !currentListMoment.value.moment.id) {
    uni.showToast({
      title: '请先选择要评论的动态',
      icon: 'none'
    });
    return;
  }
  
  try {
    const momentId = currentListMoment.value.moment.id;
    console.log('提交评论，动态ID:', momentId);
    
    await commentMoment(momentId, listCommentContent.value);
    
    // 更新评论数
    currentListMoment.value.commentCount = (currentListMoment.value.commentCount || 0) + 1;
    
    // 清空评论内容
    listCommentContent.value = '';
    currentListMoment.value = null;
    
    uni.showToast({
      title: '评论成功',
      icon: 'success'
    });
    
    // 刷新列表
    getMoments();
  } catch (error) {
    console.error('评论失败', error);
    uni.showToast({
      title: '评论失败，请重试',
      icon: 'none'
    });
  }
};

// 处理输入状态
const handleInputFocus = () => {
  isTyping.value = true;
};

const handleInputBlur = () => {
  if (!commentBoxInput.value.trim()) {
    isTyping.value = false;
  }
};

const handleInputChange = () => {
  // 有内容时保持输入状态
  isTyping.value = !!commentBoxInput.value.trim();
};
</script>

<template>
  <view class="moments-container tabbar-page-fix">
    <!-- 标题栏 -->
    <view class="header">
      <view class="title">动态</view>
      <view class="header-right">
        <text class="fa-icon publish-icon" @tap="publishMoment">&#xf055;</text>
      </view>
    </view>

    <!-- 顶部标签栏 -->
    <view class="filter-tabs">
      <view 
        class="tab-item" 
        :class="{ active: activeFilterTab === 'public' }"
        @tap="() => switchFilterTab('public')"
      >
        <text class="tab-icon"><i class="fas fa-globe"></i></text>
        <text>公开动态</text>
      </view>
      <view 
        class="tab-item" 
        :class="{ active: activeFilterTab === 'friends' }"
        @tap="() => switchFilterTab('friends')"
      >
        <text class="tab-icon"><i class="fas fa-user-friends"></i></text>
        <text>好友动态</text>
      </view>
      <view 
        class="tab-item" 
        :class="{ active: activeFilterTab === 'mine' }"
        @tap="() => switchFilterTab('mine')"
      >
        <text class="tab-icon"><i class="fas fa-user"></i></text>
        <text>我的动态</text>
      </view>
    </view>
    
    <!-- 加载中 -->
    <view class="loading-container" v-if="isLoading && momentList.length === 0">
      <text class="loading-icon"><i class="fas fa-spinner fa-spin"></i></text>
      <text>加载中...</text>
    </view>
    
    <!-- 未登录状态 -->
    <view class="not-logged-in" v-else-if="!isLoggedIn">
      <text class="login-prompt">您尚未登录</text>
      <button class="login-btn" @tap="() => uni.navigateTo({url: '/pages/login/login'})">
        <i class="fas fa-sign-in-alt"></i> 立即登录
      </button>
    </view>
    
    <!-- 已登录但动态为空 -->
    <view class="empty-container" v-else-if="momentList.length === 0">
      <text class="empty-text">
        <span v-if="activeFilterTab === 'public'">暂无公开动态</span>
        <span v-else-if="activeFilterTab === 'friends'">暂无好友动态</span>
        <span v-else>你还没有发布动态</span>
      </text>
      <button class="publish-btn" @tap="publishMoment">
        <i class="fas fa-pen"></i> 发布动态
      </button>
    </view>
    
    <!-- 动态列表 -->
    <view class="moments-list" v-if="momentList.length > 0">
      <view 
        class="moment-item" 
        v-for="(item, index) in momentList" 
        :key="item.moment.id"
        @tap="viewMomentDetail(item.moment.id)"
      >
        <!-- 用户信息 -->
        <view class="user-info">
          <image class="avatar" :src="item.user?.avatarUrl || '/static/default-avatar.png'" mode="aspectFill" />
          <view class="user-meta">
            <view class="user-name">{{ item.user?.nickname || item.user?.username || '用户' }}</view>
            <view class="moment-time">
              <i class="far fa-clock"></i> {{ formatTime(item.moment.createdAt) }}
            </view>
          </view>
          <!-- 可见性标识 -->
          <view class="visibility-badge">
            <i v-if="item.moment.visibility === 'public'" class="fas fa-globe" title="公开"></i>
            <i v-else-if="item.moment.visibility === 'friends'" class="fas fa-user-friends" title="好友可见"></i>
            <i v-else class="fas fa-lock" title="仅自己可见"></i>
          </view>
        </view>
        
        <!-- 动态内容 -->
        <view class="moment-content">{{ item.moment.content }}</view>
        
        <!-- 图片区域 -->
        <view class="image-grid" v-if="item.imageUrls && item.imageUrls.length > 0">
          <image 
            v-for="(img, imgIndex) in item.imageUrls" 
            :key="imgIndex"
            :src="img"
            mode="aspectFill"
            class="moment-image"
            :class="`grid-${Math.min(3, item.imageUrls.length)}`"
            @tap.stop="() => previewImage(img, item.imageUrls)"
          />
        </view>
        
        <!-- 操作栏 -->
        <view class="action-bar">
          <!-- 点赞按钮 -->
          <view class="action-btn" @tap.stop="handleToggleLike(item.moment.id, index)">
            <text class="action-icon">
              <i :class="item.isLiked ? 'fas fa-thumbs-up liked' : 'far fa-thumbs-up'"></i>
            </text>
            <text class="action-text">{{ item.likeCount || 0 }}</text>
          </view>
          
          <!-- 评论按钮 -->
          <view class="action-btn" @tap.stop="showCommentBox(item)">
            <text class="action-icon">
              <i class="far fa-comment-dots"></i>
            </text>
            <text class="action-text">{{ item.commentCount || 0 }}</text>
          </view>
          
          <!-- 查看详情按钮 -->
          <view class="action-btn" @tap.stop="viewMomentDetail(item.moment.id)">
            <text class="action-icon">
              <i class="far fa-eye"></i>
            </text>
            <text class="action-text">详情</text>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 加载更多 -->
    <view class="load-more" v-if="hasMore">
      <text v-if="isLoading"><i class="fas fa-spinner fa-spin"></i> 加载中...</text>
      <text v-else @tap="loadMore"><i class="fas fa-arrow-down"></i> 点击加载更多</text>
    </view>
    <view class="load-more" v-else>
      <text><i class="fas fa-check"></i> 没有更多动态了</text>
    </view>
    
    <!-- 发布按钮 -->
    <view class="publish-moment-btn" @tap="publishMoment">
      <i class="fas fa-pen"></i>
    </view>
    
    <!-- 评论框 -->
    <view class="comment-box-mask" v-if="commentBoxVisible" @tap.stop="closeCommentBox"></view>
    <view class="comment-box" v-if="commentBoxVisible">
      <!-- 顶部区域 -->
      <view class="comment-box-header">
        <text class="comment-box-title">评论</text>
        <view class="comment-box-status" v-if="isTyping">
          <text>正在输入中</text>
        </view>
        <view class="comment-box-close" @tap="closeCommentBox">
          <i class="fas fa-times"></i>
        </view>
      </view>
      
      <!-- 底部输入区域 - 移到中间区域之前 -->
      <view class="comment-box-footer">
        <input 
          class="comment-box-input" 
          v-model="commentBoxInput" 
          placeholder="写下你的评论..." 
          confirm-type="send"
          @confirm="submitCommentBoxComment"
          @focus="handleInputFocus"
          @blur="handleInputBlur"
          @input="handleInputChange"
        />
        <view 
          class="comment-box-submit" 
          :class="{ disabled: !commentBoxInput.trim() }"
          @tap="submitCommentBoxComment"
        >
          <i class="fas fa-paper-plane"></i>
        </view>
      </view>
      
      <!-- 中部评论列表 -->
      <scroll-view class="comment-box-content" scroll-y>
        <view class="comment-box-loading" v-if="isLoadingCommentList">
          <text class="loading-icon"><i class="fas fa-spinner fa-spin"></i></text>
          <text>加载中...</text>
        </view>
        
        <view class="comment-box-empty" v-else-if="commentBoxList.length === 0">
          <text>暂无评论，快来发表第一条评论吧</text>
        </view>
        
        <view class="comment-box-list" v-else>
          <view 
            class="comment-box-item" 
            v-for="(comment, idx) in commentBoxList" 
            :key="comment.comment?.id || idx"
          >
            <image 
              class="comment-user-avatar" 
              :src="comment.user?.avatarUrl || '/static/default-avatar.png'" 
              mode="aspectFill"
            />
            <view class="comment-box-item-content">
              <view class="comment-box-item-header">
                <text class="comment-user-name">{{ comment.user?.nickname || comment.user?.username || '用户' }}</text>
                <text class="comment-time">{{ formatTime(comment.comment?.createdAt) }}</text>
              </view>
              <text class="comment-text">{{ comment.comment?.content }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 添加底部评论输入框 -->
    <view class="list-comment-container" v-if="currentListMoment">
      <view class="comment-target-info">
        <text>正在回复: {{ currentListMoment.user?.nickname || currentListMoment.user?.username || '用户' }}的动态</text>
        <view class="close-btn" @tap="currentListMoment = null">
          <i class="fas fa-times"></i>
        </view>
      </view>
      <view class="list-comment-input-wrapper">
        <input 
          class="list-comment-input" 
          v-model="listCommentContent" 
          placeholder="写下你的评论..." 
          focus
          confirm-type="send"
          @confirm="submitListComment"
        />
        <view class="list-comment-submit" @tap="submitListComment">
          <i class="fas fa-paper-plane"></i>
        </view>
      </view>
    </view>

    <!-- 底部安全区域 -->
    <view class="safe-area-bottom"></view>
    
    <!-- 自定义底部标签栏 -->
    <custom-tab-bar :currentIndex="2" class="tab-bar-fixed" />
  </view>
</template>

<style lang="scss" scoped>
.moments-container {
  min-height: 100vh;
  background-color: #f8f9fa;
  padding-bottom: calc(110rpx + env(safe-area-inset-bottom)); /* 为底部TabBar留出空间 */
  box-sizing: border-box;
  /* 添加性能优化 */
  will-change: transform;
  transform: translateZ(0);
  position: relative; /* 添加相对定位，确保内容不影响固定元素 */
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  padding-top: calc(var(--status-bar-height) + 20rpx); /* 增加顶部安全区域 */
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  /* 添加性能优化 */
  will-change: transform;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  z-index: 10;
}

.title {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
}

.fa-icon {
  font-size: 46rpx;
  color: #a691ff;
  margin-left: 10rpx;
  padding: 8rpx;
  border-radius: 50%;
  transition: background-color 0.2s ease;
  
  &:active {
    background-color: rgba(0, 0, 0, 0.05);
  }
}

.filter-tabs {
  display: flex;
  background-color: #fff;
  padding: 20rpx 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
  position: sticky;
  top: 0;
  z-index: 10;
  /* 添加性能优化 */
  will-change: transform;
  transform: translateZ(0);
}

.tab-item {
  flex: 1;
  text-align: center;
  font-size: 28rpx;
  color: #666;
  padding: 16rpx 0;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: color 0.2s ease;
  
  &:active {
    background-color: rgba(0, 0, 0, 0.03);
  }
}

.tab-icon {
  font-size: 40rpx;
  margin-bottom: 8rpx;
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
  width: 40rpx;
  height: 4rpx;
  background-color: #a691ff;
  border-radius: 2rpx;
}

.loading-container,
.not-logged-in,
.empty-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
}

.loading-icon {
  font-size: 48rpx;
  color: #a691ff;
  margin-bottom: 20rpx;
}

.login-prompt {
  font-size: 32rpx;
  color: #666;
  margin-bottom: 40rpx;
}

.login-btn,
.publish-btn {
  width: 60%;
  height: 80rpx;
  line-height: 80rpx;
  background-color: #a691ff;
  color: #fff;
  font-size: 28rpx;
  border-radius: 8rpx;
  text-align: center;
}

.empty-text {
  font-size: 32rpx;
  color: #999;
  margin-bottom: 40rpx;
}

.moments-list {
  padding: 20rpx;
}

.moment-item {
  background-color: #fff;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  padding: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.03);
  transition: transform 0.15s ease;
  
  &:active {
    transform: scale(0.99);
    background-color: #fcfcfc;
  }
}

.user-info {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
}

.avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  margin-right: 20rpx;
}

.user-meta {
  flex: 1;
}

.user-name {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.moment-time {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}

.visibility-badge {
  font-size: 24rpx;
  color: #999;
}

.moment-content {
  font-size: 28rpx;
  color: #333;
  line-height: 1.6;
  margin-bottom: 20rpx;
}

.image-grid {
  display: flex;
  flex-wrap: wrap;
  margin: 0 -5rpx 15rpx;
}

.moment-image {
  width: 200rpx;
  height: 200rpx;
  margin: 5rpx;
  border-radius: 8rpx;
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

.action-bar {
  display: flex;
  border-top: 2rpx solid #f0f0f0;
  padding-top: 20rpx;
}

.action-btn {
  display: flex;
  align-items: center;
  margin-right: 40rpx;
  transition: opacity 0.2s ease;
  padding: 10rpx;
  
  &:active {
    opacity: 0.7;
  }
}

.action-icon {
  font-size: 40rpx;
  margin-right: 10rpx;
  color: #666;
  
  i.liked {
    color: #3d8af7;
  }
  
  i.far.fa-thumbs-up, i.fas.fa-thumbs-up {
    transform: scale(1.1);
  }
  
  i.far.fa-comment-dots {
    transform: scale(1.05);
  }
}

.action-text {
  font-size: 26rpx;
  color: #666;
  margin-left: 2rpx;
}

.load-more {
  text-align: center;
  padding: 20rpx 0;
}

.load-more text {
  font-size: 26rpx;
  color: #999;
}

.publish-moment-btn {
  position: fixed;
  right: 40rpx;
  bottom: calc(110rpx + env(safe-area-inset-bottom) + 20rpx); /* 调整位置，确保在TabBar上方 */
  width: 100rpx;
  height: 100rpx;
  background-color: #a691ff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6rpx 20rpx rgba(166, 145, 255, 0.3);
  z-index: 10;
  font-size: 40rpx;
  color: #fff;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  
  &:active {
    transform: scale(0.95);
    box-shadow: 0 3rpx 10rpx rgba(166, 145, 255, 0.3);
  }
}

.action-buttons {
  display: flex;
  margin-top: 20rpx;
}

.action-button {
  display: flex;
  align-items: center;
  margin-right: 40rpx;
  
  i {
    font-size: 36rpx;
    color: #999;
    margin-right: 10rpx;
    
    &.liked {
      color: #ff6b6b;
    }
  }
  
  text {
    font-size: 24rpx;
    color: #999;
  }
}

/* 评论框样式 */
.comment-box-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background-color: rgba(0, 0, 0, 0.5);
  z-index: 990;
}

.comment-box {
  position: fixed;
  bottom: 0; 
  left: 0;
  right: 0;
  width: 100%;
  height: 66vh; /* 调整为屏幕2/3高度 */
  background-color: #fff;
  border-radius: 20rpx 20rpx 0 0;
  z-index: 991;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.comment-box-header {
  padding: 20rpx 30rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1rpx solid #f0f0f0;
  background-color: #fff;
  position: relative;
  z-index: 3; /* 提高z-index确保在最上层 */
}

.comment-box-title {
  font-size: 32rpx;
  font-weight: 500;
  color: #333;
}

.comment-box-status {
  position: absolute;
  right: 80rpx;
  font-size: 24rpx;
  color: #a691ff;
  background-color: rgba(166, 145, 255, 0.1);
  padding: 6rpx 20rpx;
  border-radius: 30rpx;
}

.comment-box-close {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 36rpx;
}

.comment-box-footer {
  padding: 15rpx 30rpx;
  display: flex;
  align-items: center;
  border-top: 1rpx solid #f0f0f0;
  border-bottom: 1rpx solid #f0f0f0; /* 添加底部边框 */
  background-color: #ffffff;
  position: relative;
  z-index: 2; /* 确保输入框在评论内容之上 */
}

.comment-box-input {
  flex: 1;
  height: 70rpx; /* 恢复合理的输入框高度 */
  background-color: #f5f5f5;
  border-radius: 35rpx;
  padding: 0 30rpx;
  font-size: 28rpx;
}

.comment-box-submit {
  width: 70rpx;
  height: 70rpx;
  border-radius: 50%;
  background-color: #a691ff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-left: 20rpx;
  font-size: 28rpx;
}

.comment-box-submit.disabled {
  background-color: #d0d0d0;
}

.comment-box-content {
  flex: 1;
  padding: 0 30rpx;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.comment-box-loading,
.comment-box-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 0;
  color: #999;
  font-size: 28rpx;
}

.loading-icon {
  font-size: 48rpx;
  color: #a691ff;
  margin-bottom: 20rpx;
}

.comment-box-item {
  display: flex;
  padding: 20rpx 0; /* 减小每条评论的上下间距 */
  border-bottom: 1rpx solid #f5f5f5;
}

.comment-user-avatar {
  width: 60rpx;
  height: 60rpx;
  border-radius: 30%;
  margin-right: 15rpx; /* 减小右侧间距 */
  flex-shrink: 0;
}

.comment-box-item-content {
  flex: 1;
  min-width: 0;
}

.comment-box-item-header {
  display: flex;
  align-items: center; /* 调整为垂直居中 */
  margin-bottom: 6rpx; /* 减小下方间距 */
}

.comment-user-name {
  font-size: 26rpx;
  color: #999; /* 用户名颜色调淡 */
  font-weight: 400; /* 减小加粗程度 */
  margin-right: 15rpx;
  max-width: 40%; /* 限制最大宽度 */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.comment-time {
  font-size: 22rpx;
  color: #bbb; /* 时间颜色更淡 */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.comment-text {
  font-size: 30rpx; /* 增大评论内容字体 */
  color: #333; /* 颜色深一些，增加对比度 */
  line-height: 1.4;
  word-break: break-all;
  word-wrap: break-word;
}

/* 底部评论输入框样式 */
.list-comment-container {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #fff;
  padding: 20rpx 30rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
  z-index: 99;
}

.comment-target-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15rpx;
  font-size: 24rpx;
  color: #666;
}

.close-btn {
  font-size: 30rpx;
  padding: 10rpx;
  color: #999;
}

.list-comment-input-wrapper {
  display: flex;
  align-items: center;
}

.list-comment-input {
  flex: 1;
  height: 80rpx;
  background-color: #f5f5f5;
  border-radius: 40rpx;
  padding: 0 30rpx;
  font-size: 28rpx;
}

.list-comment-submit {
  width: 80rpx;
  height: 80rpx;
  border-radius: 40rpx;
  background-color: #a691ff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-left: 20rpx;
}

.safe-area-bottom {
  height: env(safe-area-inset-bottom);
}

/* 添加底部TabBar的强制固定样式 */
:deep(.tab-bar-fixed) {
  position: fixed !important;
  bottom: 0 !important;
  left: 0 !important;
  right: 0 !important;
  z-index: 999 !important;
  box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.06) !important;
  transform: translateZ(0) !important;
  will-change: transform !important;
}
</style> 