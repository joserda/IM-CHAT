package com.example.imbackend.service;

/**
 * 消息已读状态服务接口
 */
public interface MessageReadService {
    
    /**
     * 标记私聊消息为已读
     * 
     * @param userId 当前用户ID
     * @param otherUserId 聊天对象ID
     * @return 标记的消息数量
     */
    int markPrivateMessagesAsRead(String userId, String otherUserId);
    
    /**
     * 标记群聊消息为已读
     * 
     * @param userId 当前用户ID
     * @param groupId 群组ID
     * @return 标记的消息数量
     */
    int markGroupMessagesAsRead(String userId, String groupId);
    
    /**
     * 获取未读私聊消息数量
     * 
     * @param userId 当前用户ID
     * @param otherUserId 聊天对象ID
     * @return 未读消息数量
     */
    int getUnreadPrivateMessageCount(String userId, String otherUserId);
    
    /**
     * 获取未读群聊消息数量
     * 
     * @param userId 当前用户ID
     * @param groupId 群组ID
     * @return 未读消息数量
     */
    int getUnreadGroupMessageCount(String userId, String groupId);
    
    /**
     * 获取用户所有未读私聊消息数量
     * 
     * @param userId 用户ID
     * @return 每个聊天对象的未读消息数量
     */
    java.util.Map<String, Integer> getAllUnreadPrivateMessageCounts(String userId);
    
    /**
     * 获取用户所有未读群聊消息数量
     * 
     * @param userId 用户ID
     * @return 每个群组的未读消息数量
     */
    java.util.Map<String, Integer> getAllUnreadGroupMessageCounts(String userId);
    
    /**
     * 获取用户总未读消息数量
     * 
     * @param userId 用户ID
     * @return 未读消息总数
     */
    int getTotalUnreadMessageCount(String userId);
} 