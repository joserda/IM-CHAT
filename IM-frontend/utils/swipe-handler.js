/**
 * 滑动处理器 - 用于处理页面的左右滑动切换
 */

// Tab页面路径配置
const TAB_PATHS = [
  '/pages/message-list/message-list',
  '/pages/contacts/contacts',
  '/pages/moments/moments',
  '/pages/me/me'
];

// 变量追踪上次切换时间，防止短时间内多次切换
let lastSwitchTime = 0;
// 是否正在切换页面
let isSwitching = false;
// 防抖/节流时间间隔 (毫秒)
const THROTTLE_INTERVAL = 500;
// 是否允许循环切换 (从最后一个标签页到第一个，或从第一个到最后一个)
const ALLOW_CIRCULAR = true;

// 获取当前Tab索引
const getCurrentTabIndex = (path) => {
  if (!path) return -1;
  
  // 处理带参数的路径
  const cleanPath = path.split('?')[0];
  
  for (let i = 0; i < TAB_PATHS.length; i++) {
    if (cleanPath.includes(TAB_PATHS[i])) {
      return i;
    }
  }
  return -1;
};

// 快速获取下一个或上一个标签页
const getNextTab = (currentIndex, direction = 'next') => {
  const totalTabs = TAB_PATHS.length;
  
  if (direction === 'next') {
    // 检查是否是最后一个标签页且不允许循环
    if (currentIndex === totalTabs - 1 && !ALLOW_CIRCULAR) {
      return currentIndex; // 保持当前索引
    }
    return (currentIndex + 1) % totalTabs;
  } else {
    // 检查是否是第一个标签页且不允许循环
    if (currentIndex === 0 && !ALLOW_CIRCULAR) {
      return currentIndex; // 保持当前索引
    }
    return (currentIndex - 1 + totalTabs) % totalTabs;
  }
};

// 处理滑动切换
const handleSwipe = (currentIndex, direction) => {
  // 如果正在切换中，跳过此次操作
  if (isSwitching) return;
  
  // 检查节流时间间隔
  const now = Date.now();
  if (now - lastSwitchTime < THROTTLE_INTERVAL) {
    console.log('滑动过于频繁，忽略此次切换');
    return;
  }
  
  // 特殊情况：如果当前不是标签页面（currentIndex < 0），则不处理
  if (currentIndex < 0) return;
  
  const nextIndex = getNextTab(currentIndex, direction);
  
  // 如果没有变化，则不执行切换
  if (nextIndex === currentIndex) return;
  
  // 标记为正在切换
  isSwitching = true;
  lastSwitchTime = now;
  
  // 应用页面转场动画预设
  const animationType = direction === 'next' ? 'slide-left' : 'slide-right';
  
  // 切换到下一个标签页
  uni.switchTab({
    url: TAB_PATHS[nextIndex],
    animationType: animationType,
    success: () => {
      // 发送页面切换事件，通知自定义标签栏更新
      uni.$emit('pageChanged', nextIndex);
      console.log(`滑动切换成功: ${currentIndex} -> ${nextIndex} (${direction})`);
      
      // 页面切换后短暂延时再解除锁定，确保动画完成
      setTimeout(() => {
        isSwitching = false;
      }, 300);
    },
    fail: (err) => {
      console.error('滑动切换失败:', err);
      isSwitching = false;
    },
    complete: () => {
      // 确保锁定最终会被解除
      setTimeout(() => {
        isSwitching = false;
      }, 500);
    }
  });
};

// 初始化滑动监听
const initSwipeListener = () => {
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  const minDistance = 80; // 最小触发距离
  const maxVerticalDistance = 60; // 最大垂直距离（超过则不触发）
  const maxTime = 300; // 最大滑动时间（毫秒）
  
  // 添加过滤器以忽略输入框和滚动区域上的滑动事件
  const shouldIgnoreSwipe = (event) => {
    // 检查触摸开始的元素
    const target = event.target || {};
    const tagName = (target.tagName || '').toLowerCase();
    
    // 忽略这些元素上的滑动
    const ignoreElements = ['input', 'textarea', 'slider', 'switch', 'scroll-view'];
    
    // 检查元素及其父元素的类名，排除一些特殊区域
    let currentElement = target;
    while (currentElement) {
      const className = currentElement.className || '';
      if (typeof className === 'string') {
        // 忽略聊天区域、图片查看器等特殊区域的滑动
        if (className.includes('scroll-area') || 
            className.includes('chatroom-body') || 
            className.includes('image-viewer') ||
            className.includes('swiper') ||
            className.includes('no-swipe')) {
          return true;
        }
      }
      currentElement = currentElement.parentElement;
    }
    
    return ignoreElements.includes(tagName);
  };
  
  // 触摸开始
  uni.onTouchStart((event) => {
    // 记录起始位置和时间
    startX = event.touches[0].pageX;
    startY = event.touches[0].pageY;
    startTime = Date.now();
  });
  
  // 触摸结束
  uni.onTouchEnd((event) => {
    if (!event.changedTouches || !event.changedTouches[0]) return;
    
    // 如果应该忽略滑动，则直接返回
    if (shouldIgnoreSwipe(event)) return;
    
    const endX = event.changedTouches[0].pageX;
    const endY = event.changedTouches[0].pageY;
    const endTime = Date.now();
    
    // 如果滑动时间过长，可能是滚动操作，忽略
    if (endTime - startTime > maxTime) return;
    
    const diffX = endX - startX;
    const diffY = Math.abs(endY - startY);
    
    // 忽略垂直滑动或短距离滑动
    if (diffY > maxVerticalDistance || Math.abs(diffX) < minDistance) return;
    
    // 获取当前页面
    const pages = getCurrentPages();
    if (pages.length === 0) return;
    
    const currentPage = pages[pages.length - 1];
    const currentPath = currentPage.route;
    
    // 判断是否是标签页
    const currentIndex = getCurrentTabIndex(currentPath);
    if (currentIndex < 0) return; // 非标签页，不处理
    
    // 左滑向右 (下一个)
    if (diffX < 0) {
      handleSwipe(currentIndex, 'next');
    } 
    // 右滑向左 (上一个)
    else if (diffX > 0) {
      handleSwipe(currentIndex, 'prev');
    }
  });
  
  console.log('滑动切换监听器已初始化');
};

export default {
  initSwipeListener
}; 