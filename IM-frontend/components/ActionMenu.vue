<template>
  <view class="action-menu-container" :class="{ 'is-visible': visible }">
    <!-- 遮罩层 -->
    <view class="mask" @tap="close"></view>
    
    <!-- 菜单面板 -->
    <view class="menu-panel" :class="{ 'bottom-panel': position === 'bottom' }" :style="menuPositionStyle">
      <!-- 菜单项列表 -->
      <view class="menu-list">
        <view 
          class="menu-item" 
          v-for="(item, index) in items" 
          :key="index"
          @tap="handleSelect(item)"
        >
          <text class="item-icon fa-icon">{{ item.icon }}</text>
          <text class="item-text">{{ item.text }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { defineProps, defineEmits, computed } from 'vue';

const props = defineProps({
  // 是否可见
  visible: {
    type: Boolean,
    default: false
  },
  // 菜单项列表
  items: {
    type: Array,
    default: () => []
  },
  // 触发元素位置
  triggerRect: {
    type: Object,
    default: () => ({})
  },
  // 菜单位置：'default' 或 'bottom'
  position: {
    type: String,
    default: 'default'
  }
});

const emit = defineEmits(['select', 'close']);

// 计算菜单位置样式
const menuPositionStyle = computed(() => {
  if (props.position === 'bottom') {
    return {
      position: 'fixed',
      bottom: '0',
      left: '0',
      right: '0',
      width: '100%'
    };
  }
  
  if (props.triggerRect && Object.keys(props.triggerRect).length > 0) {
    return {
      position: 'absolute',
      top: `${props.triggerRect.bottom}px`,
      right: `${props.triggerRect.right}px`,
      transform: 'translateX(50%)'
    };
  }
  
  // 默认位置
  return {
    position: 'absolute',
    top: '90rpx',
    right: '20rpx'
  };
});

// 选择菜单项
const handleSelect = (item) => {
  emit('select', item);
  close();
};

// 关闭菜单
const close = () => {
  emit('close');
};
</script>

<style lang="scss" scoped>
.action-menu-container {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  visibility: hidden;
  opacity: 0;
  transition: opacity 0.3s;
  
  &.is-visible {
    visibility: visible;
    opacity: 1;
  }
}

.mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.2);
}

.menu-panel {
  position: absolute;
  width: 250rpx;
  background-color: transparent;
  display: flex;
  flex-direction: column;
  transform: translateY(-10rpx) scale(0.95); /* 调整起始位置和缩放 */
  opacity: 0;
  animation: fade-in-scale 0.2s forwards;
  
  &.bottom-panel {
    width: 100%;
    height: 25vh; /* 占据屏幕高度的1/4 */
    background-color: #fff;
    border-radius: 20rpx 20rpx 0 0;
    box-shadow: 0 -4rpx 16rpx rgba(0, 0, 0, 0.1);
    bottom: 0;
    left: 0;
    right: 0;
    transform: translateY(100%);
    animation: slide-up 0.3s forwards;
    
    .menu-list {
      width: 100%;
      height: 100%;
      border-radius: 20rpx 20rpx 0 0;
      display: flex;
      flex-direction: column;
    }
    
    .menu-item {
      flex: 1;
      justify-content: center;
      border-radius: 0;
    }
  }
  
  @keyframes slide-up {
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
  
  @keyframes fade-in-scale {
    to {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
  }
}

.menu-list {
  background-color: #fff;
  border-radius: 10rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.15);
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 24rpx 20rpx;
  border-bottom: 2rpx solid #f5f5f5;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:active {
    background-color: #f5f5f5;
  }
  
  .item-icon {
    margin-right: 16rpx;
    color: #a691ff;
    font-size: 32rpx;
    width: 40rpx;
    text-align: center;
  }
  
  .item-text {
    font-size: 28rpx;
    color: #333;
  }
}
</style> 