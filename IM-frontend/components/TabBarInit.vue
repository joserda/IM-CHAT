<template>
  <!-- This component doesn't render anything, it just initializes the custom tab bar -->
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue';

// 跟踪是否已挂载
const isMounted = ref(false);
const hideAttempts = ref(0);
const maxHideAttempts = 10;

// 隐藏原生标签栏的核心函数
const hideTabBar = () => {
  if (hideAttempts.value >= maxHideAttempts) return;
  
  hideAttempts.value++;
  
  // 多平台支持
  // #ifdef APP-PLUS || MP-WEIXIN || H5
  try {
    uni.hideTabBar({
      animation: false,
      success: () => {
        console.log('原生标签栏隐藏成功');
      },
      fail: (err) => {
        console.error('隐藏原生标签栏失败', err);
        
        // 失败时继续尝试
        if (hideAttempts.value < maxHideAttempts) {
          setTimeout(() => {
            hideTabBar();
          }, 200);
        }
      }
    });
  } catch (e) {
    console.error('hideTabBar error:', e);
    
    // 出错时也继续尝试
    if (hideAttempts.value < maxHideAttempts) {
      setTimeout(() => {
        hideTabBar();
      }, 200);
    }
  }
  // #endif
};

// 持续尝试隐藏标签栏，确保在各种情况下都能隐藏
const persistentHideTabBar = () => {
  // 立即尝试一次
  hideTabBar();
  
  // 然后在不同时间点再次尝试
  const timings = [100, 200, 500, 1000, 2000, 3000];
  
  timings.forEach(timing => {
    setTimeout(() => {
      if (isMounted.value) {
        hideTabBar();
      }
    }, timing);
  });
};

// 监听标签页显示事件
const setupTabBarHideListener = () => {
  uni.$on('tabPageShow', (route) => {
    // 重置计数器，允许新的尝试
    hideAttempts.value = 0;
    
    // 标签页显示时强制隐藏原生标签栏
    persistentHideTabBar();
  });
};

// 监听路由变化事件
const setupRouteChangeListener = () => {
  uni.$on('routeChanged', () => {
    // 路由变化时重置计数器
    hideAttempts.value = 0;
    
    // 路由变化后延迟一小段时间再尝试隐藏，确保原生TabBar已加载
    setTimeout(() => {
      if (isMounted.value) {
        persistentHideTabBar();
      }
    }, 100);
  });
};

// 监听页面显示事件
const setupPageShowListener = () => {
  uni.$on('onShow', (pagePath) => {
    if (!pagePath) return;
    
    // 检查是否是标签页
    const isTabPage = 
      pagePath.includes('/pages/message-list/message-list') ||
      pagePath.includes('/pages/contacts/contacts') ||
      pagePath.includes('/pages/moments/moments') ||
      pagePath.includes('/pages/me/me') ||
      pagePath.includes('pages/message-list/message-list') ||
      pagePath.includes('pages/contacts/contacts') ||
      pagePath.includes('pages/moments/moments') ||
      pagePath.includes('pages/me/me');
    
    if (isTabPage) {
      // 重置计数器
      hideAttempts.value = 0;
      
      // 标签页显示时重新尝试隐藏原生标签栏
      persistentHideTabBar();
    }
  });
};

// 设置 TabBar 重置监听器
const setupTabBarResetListener = () => {
  // 监听App.vue中的tabBar重置事件
  uni.$on('resetTabBar', () => {
    hideAttempts.value = 0;
    persistentHideTabBar();
  });
};

onMounted(() => {
  isMounted.value = true;
  
  // 初始化各种监听器
  setupTabBarHideListener();
  setupRouteChangeListener();
  setupPageShowListener();
  setupTabBarResetListener();
  
  // 组件挂载后立即尝试隐藏原生标签栏
  persistentHideTabBar();
  
  // 添加页面尺寸变化监听
  window.addEventListener('resize', () => {
    // 页面尺寸变化时可能需要重新隐藏
    hideAttempts.value = 0;
    persistentHideTabBar();
  });
});

onUnmounted(() => {
  isMounted.value = false;
  
  // 清理所有事件监听
  uni.$off('tabPageShow');
  uni.$off('routeChanged');
  uni.$off('onShow');
  uni.$off('resetTabBar');
  
  // 移除尺寸变化监听
  window.removeEventListener('resize', () => {});
});
</script> 