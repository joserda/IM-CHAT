<script>
import { useUserStore } from '@/pinia/user'
import { useMessageStore } from '@/pinia/message'
import { setupRouterGuard } from '@/utils/router-guard'
import { isAuthenticated } from '@/utils/auth'
import websocketClient from '@/utils/websocket'
import messageNotification from '@/utils/message-notification'
import websocketHandler from '@/utils/websocket-handler'
import swipeHandler from '@/utils/swipe-handler'
import TabBarInit from '@/components/TabBarInit.vue'

export default {
	onLaunch: function() {
		console.log('App Launch')
		
		// #ifdef VUE3
		// Vue3 环境初始化
		const userStore = useUserStore()
		userStore.initFromStorage()
		
		// 初始化消息 store
		const messageStore = useMessageStore()
		
		// 设置路由守卫
		setupRouterGuard()
		
		// 检查用户登录状态
		this.checkLoginStatus()
		
		// 初始化WebSocket连接
		this.initWebSocket()
		
		// 启动消息通知服务
		this.startMessageNotification()
		
		// 初始化WebSocket全局消息处理器
		this.initWebSocketHandler()
		
		// 确保标签栏被隐藏
		this.ensureTabBarHidden()
        
        // 初始化滑动处理器
        this.initSwipeHandler()
        
        // 添加路由变化监听
        this.setupRouteChangeListener()
		// #endif
	},
	
	methods: {
		// 检查用户登录状态，未登录时跳转到登录页
		checkLoginStatus() {
			setTimeout(() => {
				if (!isAuthenticated()) {
					console.log('用户未登录，跳转到登录页')
					
					// 使用reLaunch确保完全跳转到登录页
					uni.reLaunch({
						url: '/pages/login/login',
						success: () => console.log('成功跳转到登录页'),
						fail: (err) => console.error('跳转失败', err)
					})
				} else {
					console.log('用户已登录')
					
					// 如果已登录，初始化未读消息计数
					const messageStore = useMessageStore()
					messageStore.fetchConversationsAndUpdateUnread()
				}
			}, 300)
		},
		
		// 初始化WebSocket连接
		initWebSocket() {
			if (isAuthenticated()) {
				console.log('尝试建立WebSocket连接')
				websocketClient.connect()
				
				// 添加全局连接状态监听
				websocketClient.addConnectionListener((isConnected) => {
					console.log('全局WebSocket连接状态:', isConnected ? '已连接' : '已断开')
				})
				
				// 添加全局消息监听
				websocketClient.addMessageListener((message) => {
					// 收到新消息时刷新未读消息计数
					if (message.type === 'private_message' || message.type === 'group_message') {
						messageNotification.refresh()
						
						// 更新消息 store
						const messageStore = useMessageStore()
						messageStore.fetchConversationsAndUpdateUnread()
						
						// 发送一次刷新未读事件
						if (!this._lastRefreshTime || Date.now() - this._lastRefreshTime > 1000) {
                            uni.$emit('refreshUnread')
                            this._lastRefreshTime = Date.now()
                        }
					}
				})
			}
		},
		
		// 初始化WebSocket全局消息处理器
		initWebSocketHandler() {
			if (isAuthenticated()) {
				// 初始化WebSocket消息处理器
				websocketHandler.init()
			}
		},
		
		// 启动消息通知服务
		startMessageNotification() {
			if (isAuthenticated()) {
				messageNotification.startService()
			}
		},
		
		// 确保标签栏被隐藏
		ensureTabBarHidden() {
            // 立即尝试隐藏TabBar
			try {
				uni.hideTabBar({
					animation: false
				});
			} catch (e) {
				console.error('App.vue: 隐藏标签栏失败', e);
			}
			
			// 尝试多次隐藏，确保在不同时机都能隐藏成功
			const hideTimings = [100, 300, 600, 1000, 2000];
            hideTimings.forEach(timing => {
                setTimeout(() => {
                    try {
                        uni.hideTabBar({
                            animation: false
                        });
                    } catch (e) {
                        console.error(`App.vue: ${timing}ms隐藏标签栏失败`, e);
                    }
                }, timing);
            });
		},
        
        // 初始化滑动处理器
        initSwipeHandler() {
            // 初始化滑动切换功能
            swipeHandler.initSwipeListener();
        },
        
        // 设置路由变化监听器
        setupRouteChangeListener() {
            // 重写页面切换方法，以便发送路由变化事件
            const methods = ['navigateTo', 'redirectTo', 'switchTab', 'reLaunch'];
            
            methods.forEach(method => {
                const original = uni[method];
                uni[method] = (options) => {
                    // 调用原始方法
                    original.call(uni, {
                        ...options,
                        success: (res) => {
                            // 发送路由变化事件
                            setTimeout(() => {
                                uni.$emit('routeChanged');
                                
                                // 确保页面完全加载后再次尝试更新TabBar
                                setTimeout(() => {
                                    const pages = getCurrentPages();
                                    if (pages && pages.length > 0) {
                                        const currentPage = pages[pages.length - 1];
                                        const route = currentPage.route;
                                        
                                        // 检查是否是标签页
                                        const isTabPage = ['pages/message-list/message-list', 
                                                        'pages/contacts/contacts', 
                                                        'pages/moments/moments', 
                                                        'pages/me/me'].includes(route);
                                        
                                        if (isTabPage) {
                                            // 发送页面显示事件
                                            uni.$emit('tabPageShow', route);
                                            // 确保标签栏隐藏
                                            this.ensureTabBarHidden();
                                        }
                                    }
                                }, 50);
                            }, 0);
                            
                            // 调用原始成功回调
                            options.success && options.success(res);
                        },
                        fail: (err) => {
                            options.fail && options.fail(err);
                        }
                    });
                };
            });
        }
	},
	
	onShow: function() {
		console.log('App Show')
		
		// 确保标签栏被隐藏
		this.ensureTabBarHidden()
		
		// 应用恢复时，如果用户已登录但WebSocket未连接，尝试重新连接
		if (isAuthenticated()) {
			websocketClient.connect()
			
			// 应用恢复时刷新未读消息计数
			messageNotification.refresh()
		}
		
		// 触发当前页面的显示事件
		const pages = getCurrentPages();
		if (pages && pages.length > 0) {
			const currentPage = pages[pages.length - 1];
			const pagePath = currentPage.route || '';
			uni.$emit('onShow', pagePath);
		}
	},
	
	onHide: function() {
		console.log('App Hide')
	}
}
</script>

<style>
	/*每个页面公共css */
	@import './static/css/fontawesome.css';
	
	/* 为页面顶部添加安全区域，避免和状态栏重叠 */
	.page-header-safe-area {
		padding-top: var(--status-bar-height);
	}
	
	/* 带自定义导航栏的页面 */
	.custom-navbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 30rpx;
		padding-top: calc(var(--status-bar-height) + 20rpx);
		padding-bottom: 20rpx;
		background-color: #ffffff;
		position: fixed; /* 固定定位 */
		top: 0;
		left: 0;
		right: 0;
		z-index: 100;
		/* 添加性能优化 */
		will-change: transform;
		-webkit-backface-visibility: hidden;
		backface-visibility: hidden;
		/* 导航栏阴影效果 */
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
	}
	
	/* 全局安全区域样式 */
	.safe-area-top {
		padding-top: var(--status-bar-height);
	}
	
	.safe-area-bottom {
		padding-bottom: env(safe-area-inset-bottom);
	}
	
	/* 页面通用容器 */
	.page-container {
		min-height: 100vh;
		padding-top: var(--status-bar-height);
		box-sizing: border-box;
		/* 添加性能优化 */
		will-change: transform;
		transform: translateZ(0);
	}

    /* 添加页面切换过渡动画效果 */
    .uni-page-head {
      will-change: transform;
      backface-visibility: hidden;
    }

    .uni-page-body {
      will-change: transform;
      backface-visibility: hidden;
    }

    /* 修复底部TabBar区域 */
    .tabbar-page-fix {
      padding-bottom: calc(120rpx + env(safe-area-inset-bottom)) !important;
    }

    /* 固定头部导航栏的页面内容区域 */
    .fixed-header-page {
      padding-top: calc(var(--status-bar-height) + 90rpx) !important;
    }

    /* 优化下拉刷新效果 */
    .uni-pulldown-top {
      height: 80rpx !important;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }

    .uni-pulldown-top::before {
      content: '';
      width: 36rpx;
      height: 36rpx;
      border-radius: 50%;
      border: 3rpx solid transparent;
      border-top-color: #a691ff;
      animation: rotating 0.8s linear infinite;
    }

    @keyframes rotating {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    /* 修复TabBar固定定位 */
    .tab-bar-fixed {
      position: fixed !important;
      bottom: 0 !important;
      left: 0 !important;
      right: 0 !important;
      z-index: 999 !important;
      box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.06) !important;
      transform: translateZ(0) !important;
      will-change: transform !important;
    }

    /* 修复底部固定内容的间距 */
    .fixed-bottom-spacing {
      margin-bottom: env(safe-area-inset-bottom);
    }

    /* 动态发布页面顶部留白 */
    .publish-page-header {
      padding-top: calc(var(--status-bar-height) + 20rpx);
    }
</style>

<template>
  <TabBarInit />
</template>
