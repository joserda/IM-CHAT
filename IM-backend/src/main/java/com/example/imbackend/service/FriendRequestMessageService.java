package com.example.imbackend.service;

/**
 * 好友请求消息服务接口
 */
public interface FriendRequestMessageService {
    
    /**
     * 保存好友请求消息
     * 
     * @param requestId 好友请求ID
     * @param message 请求消息
     */
    void saveRequestMessage(String requestId, String message);
    
    /**
     * 获取好友请求消息
     * 
     * @param requestId 好友请求ID
     * @return 请求消息
     */
    String getRequestMessage(String requestId);
    
    /**
     * 删除好友请求消息
     * 
     * @param requestId 好友请求ID
     */
    void deleteRequestMessage(String requestId);
} 