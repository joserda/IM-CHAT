package com.example.imbackend.service.impl;

import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.pojo.entity.Group;
import com.example.imbackend.mapper.MessageMapper;
import com.example.imbackend.mapper.GroupMapper;
import com.example.imbackend.mapper.UserMapper;
import com.example.imbackend.service.ConversationService;
import com.example.imbackend.service.MessageReadService;
import com.example.imbackend.pojo.vo.ConversationVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ConversationServiceImpl implements ConversationService {

    @Autowired
    private RedisTemplate<String, String> redisTemplate;
    
    @Autowired
    private UserMapper userMapper;
    
    @Autowired
    private GroupMapper groupMapper;
    
    @Autowired
    private MessageMapper messageMapper;
    
    @Autowired
    private MessageReadService messageReadService;
    
    // Redis key patterns
    private static final String USER_CONVERSATIONS_KEY = "user:%s:conversations";
    private static final String CONVERSATION_DETAILS_KEY = "conversation:%s:%s:%s"; // userId:type:targetId
    
    @Override
    public List<ConversationVO> getUserConversations(String userId) {
        // 获取用户的会话列表
        String userConversationsKey = String.format(USER_CONVERSATIONS_KEY, userId);
        Set<String> conversationIds = redisTemplate.opsForZSet().reverseRange(userConversationsKey, 0, -1);
        
        if (conversationIds == null || conversationIds.isEmpty()) {
            return new ArrayList<>();
        }
        
        List<ConversationVO> conversations = new ArrayList<>();
        
        for (String conversationId : conversationIds) {
            // 会话ID格式: type:targetId
            String[] parts = conversationId.split(":");
            if (parts.length != 2) {
                continue;
            }
            
            String type = parts[0];
            String targetId = parts[1];
            
            // 获取会话详情
            String conversationDetailsKey = String.format(CONVERSATION_DETAILS_KEY, userId, type, targetId);
            String lastMessageId = redisTemplate.opsForValue().get(conversationDetailsKey);
            
            if (lastMessageId == null) {
                continue;
            }
            
            // 获取最后一条消息
            Message lastMessage = messageMapper.selectById(lastMessageId);
            
            // 获取未读消息数量
            int unreadCount = 0;
            if ("private".equals(type)) {
                unreadCount = messageReadService.getUnreadPrivateMessageCount(userId, targetId);
                // 获取用户信息
                User user = userMapper.selectById(targetId);
                if (user != null) {
                    conversations.add(ConversationVO.fromUser(user, lastMessage, unreadCount));
                }
            } else if ("group".equals(type)) {
                unreadCount = messageReadService.getUnreadGroupMessageCount(userId, targetId);
                // 获取群组信息
                Group group = groupMapper.selectById(targetId);
                if (group != null) {
                    conversations.add(ConversationVO.fromGroup(group, lastMessage, unreadCount));
                }
            }
        }
        
        return conversations;
    }
    
    @Override
    public boolean updatePrivateConversation(String userId, String otherUserId, String lastMessageId) {
        try {
            // 为当前用户更新会话
            updateConversation(userId, "private", otherUserId, lastMessageId);
            
            // 为对方用户更新会话
            updateConversation(otherUserId, "private", userId, lastMessageId);
            
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    @Override
    public boolean updateGroupConversation(String userId, String groupId, String lastMessageId) {
        try {
            // 更新用户的群聊会话
            updateConversation(userId, "group", groupId, lastMessageId);
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    @Override
    public boolean deleteConversation(String userId, String targetId, String type) {
        try {
            // 从用户会话列表中移除
            String userConversationsKey = String.format(USER_CONVERSATIONS_KEY, userId);
            String conversationId = type + ":" + targetId;
            redisTemplate.opsForZSet().remove(userConversationsKey, conversationId);
            
            // 删除会话详情
            String conversationDetailsKey = String.format(CONVERSATION_DETAILS_KEY, userId, type, targetId);
            redisTemplate.delete(conversationDetailsKey);
            
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    @Override
    public boolean markConversationAsRead(String userId, String targetId, String type) {
        try {
            // 标记消息为已读
            if ("private".equals(type)) {
                messageReadService.markPrivateMessagesAsRead(userId, targetId);
            } else if ("group".equals(type)) {
                messageReadService.markGroupMessagesAsRead(userId, targetId);
            }
            
            return true;
        } catch (Exception e) {
            e.printStackTrace();
            return false;
        }
    }
    
    /**
     * 更新会话信息
     */
    private void updateConversation(String userId, String type, String targetId, String lastMessageId) {
        // 会话ID格式: type:targetId
        String conversationId = type + ":" + targetId;
        
        // 用户会话列表，按时间排序
        String userConversationsKey = String.format(USER_CONVERSATIONS_KEY, userId);
        
        // 会话详情
        String conversationDetailsKey = String.format(CONVERSATION_DETAILS_KEY, userId, type, targetId);
        
        // 更新最后一条消息ID
        redisTemplate.opsForValue().set(conversationDetailsKey, lastMessageId);
        
        // 更新会话列表，使用消息时间戳作为排序分数
        long timestamp = System.currentTimeMillis();
        redisTemplate.opsForZSet().add(userConversationsKey, conversationId, timestamp);
    }
} 