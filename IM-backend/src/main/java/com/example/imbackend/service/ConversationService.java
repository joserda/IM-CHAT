package com.example.imbackend.service;

import com.example.imbackend.pojo.vo.ConversationVO;

import java.util.List;

/**
 * 会话服务接口
 */
public interface ConversationService {
    
    /**
     * 获取用户的所有会话列表
     * 
     * @param userId 用户ID
     * @return 会话列表
     */
    List<ConversationVO> getUserConversations(String userId);
    
    /**
     * 创建或更新私聊会话
     * 
     * @param userId 当前用户ID
     * @param otherUserId 聊天对象ID
     * @param lastMessageId 最后一条消息ID
     * @return 是否成功
     */
    boolean updatePrivateConversation(String userId, String otherUserId, String lastMessageId);
    
    /**
     * 创建或更新群聊会话
     * 
     * @param userId 用户ID
     * @param groupId 群组ID
     * @param lastMessageId 最后一条消息ID
     * @return 是否成功
     */
    boolean updateGroupConversation(String userId, String groupId, String lastMessageId);
    
    /**
     * 删除会话
     * 
     * @param userId 用户ID
     * @param targetId 目标ID (用户ID或群组ID)
     * @param type 会话类型 ("private"或"group")
     * @return 是否成功
     */
    boolean deleteConversation(String userId, String targetId, String type);
    
    /**
     * 将会话设为已读
     * 
     * @param userId 用户ID
     * @param targetId 目标ID (用户ID或群组ID)
     * @param type 会话类型 ("private"或"group")
     * @return 是否成功
     */
    boolean markConversationAsRead(String userId, String targetId, String type);
} 