<template>
  <view class="tab-bar-container" :style="safeAreaStyle">
    <view 
      v-for="(item, index) in tabList" 
      :key="index" 
      class="tab-item" 
      :class="{ active: current === index }"
      @tap="switchTab(index, item.pagePath)"
    >
      <view class="tab-icon">
        <image v-if="current === index" :src="item.selectedIconPath" class="icon-image" mode="aspectFit"></image>
        <image v-else :src="item.iconPath" class="icon-image" mode="aspectFit"></image>
        <view class="badge" v-if="item.badge && item.badge > 0">{{ item.badge > 99 ? '99+' : item.badge }}</view>
      </view>
      <text class="tab-text" :class="{ 'active-text': current === index }">{{ item.text }}</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, computed, watch, onUnmounted, reactive, nextTick, onActivated } from 'vue';
import { useMessageStore } from '@/pinia/message';

const props = defineProps({
  currentIndex: {
    type: Number,
    default: 0
  }
});

// 使用防抖机制避免多次渲染和状态更新
let tabSwitchTimer = null;
let routeSyncTimer = null;
let updateTimer = null;

const current = ref(props.currentIndex);
const safeAreaBottom = ref(0);
const messageStore = useMessageStore();
const refreshEventThrottleTimer = ref(null);
const isSwitching = ref(false);

// 计算安全区域样式，减少模板中的复杂计算
const safeAreaStyle = computed(() => {
  return {
    paddingBottom: `${safeAreaBottom.value}px`
  };
});

// 未读消息总数
const unreadMessageCount = computed(() => {
  return messageStore.totalUnreadCount || 0;
});

// 标签页配置 - 使用静态资源路径代替图标字体，提高渲染性能
const tabList = reactive([
  {
    pagePath: '/pages/message-list/message-list',
    text: '消息',
    iconPath: '/static/tabbar/message.svg',
    selectedIconPath: '/static/tabbar/message-active.svg',
    badge: 0
  },
  {
    pagePath: '/pages/contacts/contacts',
    text: '联系人',
    iconPath: '/static/tabbar/contacts.svg',
    selectedIconPath: '/static/tabbar/contacts-active.svg',
    badge: 0
  },
  {
    pagePath: '/pages/moments/moments',
    text: '动态',
    iconPath: '/static/tabbar/moments.svg',
    selectedIconPath: '/static/tabbar/moments-active.svg',
    badge: 0
  },
  {
    pagePath: '/pages/me/me',
    text: '我的',
    iconPath: '/static/tabbar/me.svg',
    selectedIconPath: '/static/tabbar/me-active.svg',
    badge: 0
  }
]);

// 更新消息角标的方法
const updateMessageBadge = () => {
  tabList[0].badge = unreadMessageCount.value;
};

// 切换标签页 - 优化切换逻辑
const switchTab = (index, url) => {
  // 防止重复点击或正在切换中
  if (current.value === index || isSwitching.value) return;
  
  // 设置切换状态，防止短时间内多次触发
  isSwitching.value = true;
  
  // 立即更新当前索引，提供即时视觉反馈
  current.value = index;
  
  // 清除旧定时器
  if (tabSwitchTimer) {
    clearTimeout(tabSwitchTimer);
  }
  
  // 切换前先触发pageChanged事件，让其他组件提前准备
  uni.$emit('pageWillChange', index);
  
  // 使用uni.switchTab进行跳转
  uni.switchTab({
    url,
    success: () => {
      // 跳转成功后再次确认索引正确，防止状态不同步
      current.value = index;
      
      // 延迟发送页面变更事件，确保DOM已更新
      nextTick(() => {
        uni.$emit('pageChanged', index);
      });
    },
    fail: (err) => {
      console.error('标签页切换失败:', err);
      // 切换失败时回滚状态
      syncWithCurrentRoute();
    },
    complete: () => {
      // 设置延时解除切换锁定状态，防止频繁切换
      tabSwitchTimer = setTimeout(() => {
        isSwitching.value = false;
      }, 300);
    }
  });
};

// 与当前路由同步标签栏状态
const syncWithCurrentRoute = () => {
  const pages = getCurrentPages();
  if (!pages || pages.length === 0) return;
  
  const currentPage = pages[pages.length - 1];
  const currentRoute = currentPage.route || '';
  
  let foundIndex = -1;
  
  tabList.forEach((tab, index) => {
    // 移除开头的斜杠以匹配route格式
    const tabPath = tab.pagePath.substring(1);
    if (currentRoute === tabPath) {
      foundIndex = index;
    }
  });
  
  // 只有当找到匹配项且与当前不同时才更新
  if (foundIndex !== -1 && foundIndex !== current.value) {
    current.value = foundIndex;
  }
};

// 初始化消息监听 - 优化事件处理
const initMessageListener = () => {
  // 使用节流方式监听消息更新事件
  uni.$on('unreadMessageCountChanged', (count) => {
    if (refreshEventThrottleTimer.value) {
      clearTimeout(refreshEventThrottleTimer.value);
    }
    
    refreshEventThrottleTimer.value = setTimeout(() => {
      tabList[0].badge = count;
      refreshEventThrottleTimer.value = null;
    }, 200);
  });
  
  // 监听页面即将切换事件
  uni.$on('pageWillChange', (index) => {
    if (index !== undefined && index >= 0 && index < tabList.length) {
      current.value = index;
    }
  });
  
  // 监听页面已切换事件
  uni.$on('pageChanged', (index) => {
    if (index !== undefined && index >= 0 && index < tabList.length) {
      current.value = index;
    }
  });
  
  // 监听路由变化事件
  uni.$on('routeChanged', () => {
    // 延迟同步，确保路由已完全更新
    if (routeSyncTimer) {
      clearTimeout(routeSyncTimer);
    }
    
    routeSyncTimer = setTimeout(() => {
      syncWithCurrentRoute();
    }, 50);
  });
  
  // 全局监听页面显示事件
  uni.$on('onShow', () => {
    // 每次页面显示时同步一次路由
    syncWithCurrentRoute();
    
    // 刷新未读消息数
    updateMessageBadge();
  });
};

// 清理消息监听
const cleanupMessageListener = () => {
  if (refreshEventThrottleTimer.value) {
    clearTimeout(refreshEventThrottleTimer.value);
  }
  
  if (tabSwitchTimer) {
    clearTimeout(tabSwitchTimer);
  }
  
  if (routeSyncTimer) {
    clearTimeout(routeSyncTimer);
  }
  
  if (updateTimer) {
    clearTimeout(updateTimer);
  }
  
  uni.$off('unreadMessageCountChanged');
  uni.$off('pageWillChange');
  uni.$off('pageChanged');
  uni.$off('routeChanged');
  uni.$off('onShow');
};

// 获取底部安全区域高度
const getSafeAreaBottom = () => {
  try {
    const systemInfo = uni.getSystemInfoSync();
    const safeArea = systemInfo.safeArea;
    
    if (safeArea) {
      const bottom = systemInfo.screenHeight - safeArea.bottom;
      safeAreaBottom.value = bottom;
    } else {
      // 默认值
      safeAreaBottom.value = 0;
    }
  } catch (e) {
    console.error('获取安全区域失败:', e);
    safeAreaBottom.value = 0;
  }
};

// 监听当前索引变化
watch(() => props.currentIndex, (newVal) => {
  if (newVal >= 0 && newVal < tabList.length && !isSwitching.value) {
    // 只在非切换状态时响应props变化
    current.value = newVal;
  }
}, { immediate: true });

// 监听未读消息变化
watch(() => unreadMessageCount.value, () => {
  // 使用debounce避免频繁更新
  if (updateTimer) {
    clearTimeout(updateTimer);
  }
  
  updateTimer = setTimeout(() => {
    updateMessageBadge();
  }, 100);
});

// 处理页面激活事件 (用于keep-alive场景)
onActivated(() => {
  syncWithCurrentRoute();
  updateMessageBadge();
});

// 获取并更新未读消息数
const getAndUpdateUnreadCount = async () => {
  try {
    // 直接使用messageStore中的totalUnreadCount
    tabList[0].badge = unreadMessageCount.value;
    console.log('更新未读消息数:', tabList[0].badge);
  } catch (error) {
    console.error('获取未读消息数失败:', error);
  }
};

// 生命周期钩子
onMounted(() => {
  // 初始化安全区域高度
  getSafeAreaBottom();
  
  // 初始化消息监听
  initMessageListener();
  
  // 初始获取一次未读消息数
  getAndUpdateUnreadCount();
  
  // 每隔30秒更新一次未读消息数
  const intervalId = setInterval(() => {
    getAndUpdateUnreadCount();
  }, 30000);
  
  // 确保原生标签栏被隐藏
  uni.hideTabBar({
    animation: false
  });
  
  // 初始同步当前路由
  nextTick(() => {
    syncWithCurrentRoute();
  });
  
  // 发出tabBar已挂载事件
  uni.$emit('tabBarMounted');
  
  // 组件卸载时清理
  onUnmounted(() => {
    if (intervalId) clearInterval(intervalId);
    
    // 移除事件监听
    uni.$off('unreadMessageCountChanged');
    uni.$off('pageWillChange');
    uni.$off('pageChanged');
  });
});

// 监听未读消息数变化，及时更新badge
watch(() => unreadMessageCount.value, (newCount) => {
  tabList[0].badge = newCount;
});
</script>

<style lang="scss" scoped>
.tab-bar-container {
  display: flex;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #ffffff;
  box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.06);
  z-index: 999;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
  height: 110rpx; /* 保持固定高度 */
  box-sizing: content-box; /* 确保padding不影响高度 */
  padding-bottom: env(safe-area-inset-bottom); /* 使用iOS安全区域 */
  transition: transform 0.2s ease;
  transform: translate3d(0, 0, 0);
  /* 增强硬件加速 */
  will-change: transform, opacity;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  -webkit-transform: translateZ(0);
  
  /* iOS特有样式 */
  @supports (-webkit-overflow-scrolling: touch) {
    background-color: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
  }
  
  /* Android特有样式 */
  @supports not (-webkit-overflow-scrolling: touch) {
    background-color: #ffffff;
    transform: translate3d(0, 0, 0);
  }
}

.tab-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 90rpx;
  padding: 10rpx 0;
  position: relative;
  overflow: hidden; /* 避免内容溢出 */
  touch-action: manipulation; /* 优化触摸响应 */
  -webkit-tap-highlight-color: transparent; /* 移除触摸高亮 */
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: transparent;
    transition: background-color 0.15s ease;
  }
  
  &:active::after {
    background-color: rgba(0,0,0,0.05);
  }
  
  /* 活跃状态时添加轻微的弹跳动画 */
  &.active {
    animation: tabBounce 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
}

@keyframes tabBounce {
  0%, 100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-4rpx);
  }
  80% {
    transform: translateY(-2rpx);
  }
}

.tab-icon {
  position: relative;
  margin-bottom: 6rpx;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 50rpx;
  width: 50rpx;
}

.icon-image {
  width: 46rpx;
  height: 46rpx;
  transform: translateZ(0); /* 硬件加速 */
  will-change: transform, opacity;
  transition: transform 0.2s ease;
}

.badge {
  position: absolute;
  top: -8rpx;
  right: -14rpx;
  background-color: #ff5252;
  color: #ffffff;
  font-size: 20rpx;
  height: 32rpx;
  min-width: 32rpx;
  padding: 0 6rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 4px rgba(255, 82, 82, 0.2);
  transform: scale(0.95) translateZ(0);
  will-change: transform, opacity;
  transition: transform 0.2s ease, opacity 0.2s ease;
  z-index: 1;
  
  /* 添加脉冲动画，提高用户注意度 */
  animation: badgePulse 2s infinite;
}

@keyframes badgePulse {
  0% {
    transform: scale(0.95) translateZ(0);
  }
  50% {
    transform: scale(1.05) translateZ(0);
  }
  100% {
    transform: scale(0.95) translateZ(0);
  }
}

.tab-text {
  font-size: 22rpx;
  color: #999999;
  line-height: 1;
  text-align: center;
  transition: all 0.25s ease;
  transform: translateZ(0);
  will-change: color, font-weight;
  width: 100%;
  
  &.active-text {
    color: #a691ff;
    font-weight: 500;
    transform: scale(1.02) translateZ(0);
  }
}

.tab-item.active {
  .icon-image {
    transform: translateY(-2rpx) scale(1.05) translateZ(0);
  }
}
</style> 