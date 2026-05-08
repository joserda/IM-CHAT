import { getTokenFromStorage } from './auth'

class WebSocketClient {
  constructor() {
    this.socket = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectInterval = 3000
    this.messageListeners = []
    this.connectionListeners = []
    this.isConnecting = false
  }

  // 建立连接
  connect() {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      console.log('WebSocket连接已存在')
      return
    }

    if (this.isConnecting) {
      console.log('WebSocket正在连接中')
      return
    }

    this.isConnecting = true
    const token = getTokenFromStorage()
    
    if (!token) {
      console.log('未找到登录令牌，WebSocket连接已取消')
      this.isConnecting = false
      return
    }

    // 实际项目中应该指定服务器地址
    const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
    const baseUrl = process.env.NODE_ENV === 'development' 
      ? 'localhost:8888' 
      : window.location.host
    
    const url = `${wsProtocol}://${baseUrl}/ws?token=${token}`

    try {
      this.socket = new WebSocket(url)

      this.socket.onopen = () => {
        console.log('WebSocket连接已建立')
        this.reconnectAttempts = 0
        this.isConnecting = false
        this._notifyConnectionListeners(true)
      }

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          this._notifyMessageListeners(data)
        } catch (error) {
          console.error('解析WebSocket消息失败:', error)
        }
      }

      this.socket.onclose = () => {
        console.log('WebSocket连接已关闭')
        this.isConnecting = false
        this._notifyConnectionListeners(false)
        this._attemptReconnect()
      }

      this.socket.onerror = (error) => {
        console.error('WebSocket错误:', error)
        this.isConnecting = false
        this._notifyConnectionListeners(false)
      }
    } catch (error) {
      console.error('创建WebSocket连接失败:', error)
      this.isConnecting = false
      this._attemptReconnect()
    }
  }

  // 断开连接
  disconnect() {
    if (this.socket) {
      this.socket.close()
      this.socket = null
    }
  }

  // 添加消息监听器
  addMessageListener(listener) {
    if (typeof listener === 'function' && !this.messageListeners.includes(listener)) {
      this.messageListeners.push(listener)
    }
  }

  // 移除消息监听器
  removeMessageListener(listener) {
    const index = this.messageListeners.indexOf(listener)
    if (index !== -1) {
      this.messageListeners.splice(index, 1)
    }
  }

  // 添加连接状态监听器
  addConnectionListener(listener) {
    if (typeof listener === 'function' && !this.connectionListeners.includes(listener)) {
      this.connectionListeners.push(listener)
    }
  }

  // 移除连接状态监听器
  removeConnectionListener(listener) {
    const index = this.connectionListeners.indexOf(listener)
    if (index !== -1) {
      this.connectionListeners.splice(index, 1)
    }
  }

  // 发送消息
  sendMessage(message) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      if (typeof message === 'object') {
        this.socket.send(JSON.stringify(message))
      } else {
        this.socket.send(message)
      }
      return true
    } else {
      console.error('WebSocket未连接，无法发送消息')
      return false
    }
  }

  // 尝试重新连接
  _attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++
      console.log(`尝试重新连接(${this.reconnectAttempts}/${this.maxReconnectAttempts})...`)
      
      setTimeout(() => {
        this.connect()
      }, this.reconnectInterval)
    } else {
      console.log('达到最大重连次数，放弃重连')
    }
  }

  // 通知所有消息监听器
  _notifyMessageListeners(message) {
    this.messageListeners.forEach(listener => {
      try {
        listener(message)
      } catch (error) {
        console.error('消息监听器执行错误:', error)
      }
    })
  }

  // 通知所有连接监听器
  _notifyConnectionListeners(isConnected) {
    this.connectionListeners.forEach(listener => {
      try {
        listener(isConnected)
      } catch (error) {
        console.error('连接监听器执行错误:', error)
      }
    })
  }
}

// 单例模式
const websocketClient = new WebSocketClient()

export default websocketClient 