package com.example.imbackend.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.mapper.MessageMapper;
import com.example.imbackend.service.MessageReadService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 消息已读状态服务实现类
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class MessageReadServiceImpl implements MessageReadService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final MessageMapper messageMapper;

    // Redis键前缀
    private static final String PRIVATE_READ_PREFIX = "message:read:private:";
    private static final String GROUP_READ_PREFIX = "message:read:group:";
    
    // 默认的初始已读时间（2000年1月1日）- 替代LocalDateTime.MIN，避免数据库错误
    private static final LocalDateTime DEFAULT_READ_TIME = LocalDateTime.of(2000, 1, 1, 0, 0, 0);

    @Override
    public int markPrivateMessagesAsRead(String userId, String otherUserId) {
        // 获取用户和聊天对象之间的消息
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Message::getSenderId, otherUserId)
                .eq(Message::getReceiverId, userId)
                .isNull(Message::getGroupId);

        // 查找所有未读消息
        List<Message> unreadMessages = messageMapper.selectList(queryWrapper);
        
        if (unreadMessages.isEmpty()) {
            return 0;
        }

        // 将最后一条消息的时间戳保存到Redis，表示该时间点之前的消息已读
        Message latestMessage = unreadMessages.stream()
                .max((m1, m2) -> m1.getSentAt().compareTo(m2.getSentAt()))
                .orElse(null);

        if (latestMessage != null) {
            // 保存已读时间戳，键格式: message:read:private:用户ID:聊天对象ID
            String redisKey = PRIVATE_READ_PREFIX + userId + ":" + otherUserId;
            redisTemplate.opsForValue().set(redisKey, latestMessage.getSentAt().toString());
            log.info("Marked {} private messages as read for user {} from {}", unreadMessages.size(), userId, otherUserId);
            return unreadMessages.size();
        }

        return 0;
    }

    @Override
    public int markGroupMessagesAsRead(String userId, String groupId) {
        // 获取群组中的消息
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Message::getGroupId, groupId)
                .ne(Message::getSenderId, userId); // 排除自己发送的消息

        // 查找所有消息
        List<Message> groupMessages = messageMapper.selectList(queryWrapper);
        
        if (groupMessages.isEmpty()) {
            return 0;
        }

        // 将最后一条消息的时间戳保存到Redis，表示该时间点之前的消息已读
        Message latestMessage = groupMessages.stream()
                .max((m1, m2) -> m1.getSentAt().compareTo(m2.getSentAt()))
                .orElse(null);

        if (latestMessage != null) {
            // 保存已读时间戳，键格式: message:read:group:用户ID:群组ID
            String redisKey = GROUP_READ_PREFIX + userId + ":" + groupId;
            redisTemplate.opsForValue().set(redisKey, latestMessage.getSentAt().toString());
            log.info("Marked {} group messages as read for user {} in group {}", groupMessages.size(), userId, groupId);
            return groupMessages.size();
        }

        return 0;
    }

    @Override
    public int getUnreadPrivateMessageCount(String userId, String otherUserId) {
        // 获取已读时间戳
        String redisKey = PRIVATE_READ_PREFIX + userId + ":" + otherUserId;
        String readTimeStr = (String) redisTemplate.opsForValue().get(redisKey);
        LocalDateTime readTime = readTimeStr != null ? LocalDateTime.parse(readTimeStr) : DEFAULT_READ_TIME;

        // 查询未读消息数量
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Message::getSenderId, otherUserId)
                .eq(Message::getReceiverId, userId)
                .isNull(Message::getGroupId)
                .gt(Message::getSentAt, readTime);

        return messageMapper.selectCount(queryWrapper).intValue();
    }

    @Override
    public int getUnreadGroupMessageCount(String userId, String groupId) {
        // 获取已读时间戳
        String redisKey = GROUP_READ_PREFIX + userId + ":" + groupId;
        String readTimeStr = (String) redisTemplate.opsForValue().get(redisKey);
        LocalDateTime readTime = readTimeStr != null ? LocalDateTime.parse(readTimeStr) : DEFAULT_READ_TIME;

        // 查询未读消息数量
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Message::getGroupId, groupId)
                .ne(Message::getSenderId, userId) // 排除自己发送的消息
                .gt(Message::getSentAt, readTime);

        return messageMapper.selectCount(queryWrapper).intValue();
    }

    @Override
    public Map<String, Integer> getAllUnreadPrivateMessageCounts(String userId) {
        Map<String, Integer> result = new HashMap<>();
        
        // 获取所有与当前用户相关的私聊消息发送者
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Message::getReceiverId, userId)
                .isNull(Message::getGroupId)
                .select(Message::getSenderId)
                .groupBy(Message::getSenderId);
        
        List<Message> messages = messageMapper.selectList(queryWrapper);
        List<String> senderIds = messages.stream()
                .map(Message::getSenderId)
                .collect(Collectors.toList());
        
        // 获取每个聊天对象的未读消息数量
        for (String senderId : senderIds) {
            int count = getUnreadPrivateMessageCount(userId, senderId);
            if (count > 0) {
                result.put(senderId, count);
            }
        }
        
        return result;
    }

    @Override
    public Map<String, Integer> getAllUnreadGroupMessageCounts(String userId) {
        Map<String, Integer> result = new HashMap<>();
        
        // 获取所有与当前用户相关的群组消息
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.isNotNull(Message::getGroupId)
                .ne(Message::getSenderId, userId) // 排除自己发送的消息
                .select(Message::getGroupId)
                .groupBy(Message::getGroupId);
        
        List<Message> messages = messageMapper.selectList(queryWrapper);
        List<String> groupIds = messages.stream()
                .map(Message::getGroupId)
                .collect(Collectors.toList());
        
        // 获取每个群组的未读消息数量
        for (String groupId : groupIds) {
            int count = getUnreadGroupMessageCount(userId, groupId);
            if (count > 0) {
                result.put(groupId, count);
            }
        }
        
        return result;
    }

    @Override
    public int getTotalUnreadMessageCount(String userId) {
        // 获取所有私聊未读消息数量
        Map<String, Integer> privateUnreads = getAllUnreadPrivateMessageCounts(userId);
        int privateTotal = privateUnreads.values().stream().mapToInt(Integer::intValue).sum();
        
        // 获取所有群聊未读消息数量
        Map<String, Integer> groupUnreads = getAllUnreadGroupMessageCounts(userId);
        int groupTotal = groupUnreads.values().stream().mapToInt(Integer::intValue).sum();
        
        return privateTotal + groupTotal;
    }
} 