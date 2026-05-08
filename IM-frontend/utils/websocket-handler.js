import websocketClient from './websocket'
import { updatePrivateConversation, updateGroupConversation } from '@/api/conversation'
import messageNotification from './message-notification'

/**
 * WebSocket消息处理器
 * 处理接收到的实时消息并更新会话列表
 */
class WebSocketHandler {
  constructor() {
    this.initialized = false;
  }

  /**
   * 初始化处理器，设置消息监听
   */
  init() {
    if (this.initialized) return;

    // 添加WebSocket消息监听
    websocketClient.addMessageListener(this.handleWebSocketMessage.bind(this));
    
    this.initialized = true;
    console.log('WebSocket消息处理器初始化完成');
  }

  /**
   * 处理WebSocket消息
   * @param {Object} message - 接收到的消息对象
   */
  handleWebSocketMessage(message) {
    console.log('收到WebSocket消息:', message);

    try {
      // 根据消息类型处理
      if (message.type === 'private_message') {
        this.handlePrivateMessage(message.data);
      } else if (message.type === 'group_message') {
        this.handleGroupMessage(message.data);
      }
    } catch (error) {
      console.error('处理WebSocket消息出错:', error);
    }
  }

  /**
   * 处理私聊消息
   * @param {Object} messageData - 消息数据
   */
  async handlePrivateMessage(messageData) {
    if (!messageData) return;

    // 获取当前用户ID
    const currentUserId = this.getCurrentUserId();
    if (!currentUserId) return;
    
    // 如果当前用户是消息接收者，更新会话
    if (currentUserId === messageData.receiverId) {
      try {
        // 自动创建或更新会话
        await updatePrivateConversation(messageData.senderId, messageData.id);
        
        // 刷新消息通知计数
        messageNotification.refresh();
        
        console.log('已为私聊消息创建/更新会话');
      } catch (error) {
        console.error('为私聊消息创建/更新会话失败:', error);
      }
    }
  }

  /**
   * 处理群聊消息
   * @param {Object} messageData - 消息数据
   */
  async handleGroupMessage(messageData) {
    if (!messageData || !messageData.groupId) return;

    // 获取当前用户ID
    const currentUserId = this.getCurrentUserId();
    if (!currentUserId) return;
    
    // 忽略自己发送的消息（因为发送时已经更新过会话）
    if (currentUserId === messageData.senderId) {
      return;
    }
    
    try {
      // 自动创建或更新群聊会话
      await updateGroupConversation(messageData.groupId, messageData.id);
      
      // 刷新消息通知计数
      messageNotification.refresh();
      
      console.log('已为群聊消息创建/更新会话');
    } catch (error) {
      console.error('为群聊消息创建/更新会话失败:', error);
    }
  }

  /**
   * 获取当前用户ID
   * @returns {string|null} 当前用户ID
   */
  getCurrentUserId() {
    try {
      const userInfoStr = uni.getStorageSync('userInfo');
      if (!userInfoStr) return null;
      
      // 尝试解析JSON字符串
      const userInfo = typeof userInfoStr === 'string' ? JSON.parse(userInfoStr) : userInfoStr;
      return userInfo?.id || null;
    } catch (error) {
      console.error('获取当前用户ID失败:', error);
      return null;
    }
  }
}

// 创建单例实例
const websocketHandler = new WebSocketHandler();

export default websocketHandler; 