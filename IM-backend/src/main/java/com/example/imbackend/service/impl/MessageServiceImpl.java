package com.example.imbackend.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.mapper.MessageMapper;
import com.example.imbackend.mapper.UserMapper;
import com.example.imbackend.netty.NettyWebSocketServer;
import com.example.imbackend.service.ConversationService;
import com.example.imbackend.service.GroupService;
import com.example.imbackend.service.MessageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.HashMap;

/**
 * 消息服务实现类
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MessageServiceImpl implements MessageService {

    private final MessageMapper messageMapper;
    private final UserMapper userMapper;
    private final GroupService groupService;
    private final ConversationService conversationService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Message sendPrivateMessage(String senderId, String receiverId, String content, String contentType) {
        // 检查接收者是否存在
        User receiver = userMapper.selectById(receiverId);
        if (receiver == null) {
            throw new IllegalArgumentException("接收者不存在");
        }
        
        // 创建消息
        Message message = new Message();
        message.setSenderId(senderId);
        message.setReceiverId(receiverId);
        message.setGroupId(null); // 私聊消息，群组ID为空
        message.setContentType(contentType);
        message.setContent(content);
        message.setSentAt(LocalDateTime.now());
        
        // 保存消息
        messageMapper.insert(message);
        
        // 更新会话列表
        conversationService.updatePrivateConversation(senderId, receiverId, message.getId());
        
        // 通过Netty WebSocket推送消息给接收者
        NettyWebSocketServer.sendPrivateMessage(message);
        
        return message;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Message sendPrivateFileMessage(String senderId, String receiverId, String fileName, String contentType, String fileUrl) {
        log.info("发送私聊文件消息: 发送者ID={}, 接收者ID={}, 文件名={}, 内容类型={}, 文件URL={}",
                senderId, receiverId, fileName, contentType, fileUrl);
        
        // 检查接收者是否存在
        User receiver = userMapper.selectById(receiverId);
        if (receiver == null) {
            throw new IllegalArgumentException("接收者不存在");
        }
        
        // 检查文件URL是否有效
        if (fileUrl == null || fileUrl.isEmpty()) {
            log.error("文件URL为空，无法发送文件消息");
            throw new IllegalArgumentException("文件URL为空，无法发送文件消息");
        }
        
        // 创建消息对象
        Message message = new Message();
        message.setSenderId(senderId);
        message.setReceiverId(receiverId);
        message.setGroupId(null); // 私聊消息，群组ID为空
        message.setContentType(contentType);
        message.setContent(fileName);
        message.setFileUrl(fileUrl);
        message.setSentAt(LocalDateTime.now());
        
        // 保存消息
        messageMapper.insert(message);
        log.info("私聊文件消息保存成功，消息ID: {}, 文件URL: {}", message.getId(), message.getFileUrl());
        
        // 更新会话列表
        conversationService.updatePrivateConversation(senderId, receiverId, message.getId());
        
        // 通过Netty WebSocket推送消息给接收者
        NettyWebSocketServer.sendPrivateMessage(message);
        
        return message;
    }

    @Override
    public List<Message> getPrivateMessageHistory(String currentUserId, String otherUserId, String lastMessageId, Integer limit) {
        if (limit == null || limit <= 0) {
            limit = 20; // 默认每页20条
        }
        
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        
        // 构建查询条件：(sender_id = userId AND receiver_id = otherUserId) OR (sender_id = otherUserId AND receiver_id = userId)
        queryWrapper.and(wrapper -> wrapper
                .and(w -> w.eq(Message::getSenderId, currentUserId).eq(Message::getReceiverId, otherUserId))
                .or(w -> w.eq(Message::getSenderId, otherUserId).eq(Message::getReceiverId, currentUserId))
        );
        
        // 分页条件
        if (lastMessageId != null) {
            // 获取上一页最后一条消息的发送时间
            Message lastMessage = messageMapper.selectById(lastMessageId);
            if (lastMessage != null) {
                queryWrapper.lt(Message::getSentAt, lastMessage.getSentAt());
            }
        }
        
        // 按发送时间倒序排序
        queryWrapper.orderByDesc(Message::getSentAt);
        
        // 限制返回条数
        queryWrapper.last("LIMIT " + limit);
        
        return messageMapper.selectList(queryWrapper);
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Message sendGroupMessage(String senderId, String groupId, String content, String contentType) {
        // 检查群组是否存在
        if (groupService.getGroupById(groupId) == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查发送者是否为群成员
        if (!groupService.isGroupMember(senderId, groupId)) {
            throw new IllegalArgumentException("您不是该群组成员，无法发送消息");
        }
        
        // 创建消息
        Message message = new Message();
        message.setSenderId(senderId);
        message.setReceiverId(null); // 群聊消息，接收者ID为空
        message.setGroupId(groupId);
        message.setContentType(contentType);
        message.setContent(content);
        message.setSentAt(LocalDateTime.now());
        
        // 保存消息
        messageMapper.insert(message);
        
        // 获取所有群成员的ID
        List<String> memberIds = groupService.getGroupMemberIds(groupId);
        
        // 更新所有群成员的会话列表
        for (String memberId : memberIds) {
            conversationService.updateGroupConversation(memberId, groupId, message.getId());
        }
        
        // 确保发送者的会话也被更新（如果不在memberIds中）
        if (!memberIds.contains(senderId)) {
            conversationService.updateGroupConversation(senderId, groupId, message.getId());
        }
        
        // 通过Netty WebSocket推送消息给群组成员
        NettyWebSocketServer.sendGroupMessage(message);
        
        return message;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Message sendGroupFileMessage(String senderId, String groupId, String fileName, String contentType, String fileUrl) {
        log.info("发送群聊文件消息: 发送者ID={}, 群组ID={}, 文件名={}, 内容类型={}, 文件URL={}",
                senderId, groupId, fileName, contentType, fileUrl);
        
        // 检查群组是否存在
        if (groupService.getGroupById(groupId) == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查发送者是否为群成员
        if (!groupService.isGroupMember(senderId, groupId)) {
            throw new IllegalArgumentException("您不是该群组成员，无法发送消息");
        }
        
        // 检查文件URL是否有效
        if (fileUrl == null || fileUrl.isEmpty()) {
            log.error("文件URL为空，无法发送文件消息");
            throw new IllegalArgumentException("文件URL为空，无法发送文件消息");
        }
        
        // 创建消息对象
        Message message = new Message();
        message.setSenderId(senderId);
        message.setReceiverId(null); // 群聊消息，接收者ID为空
        message.setGroupId(groupId);
        message.setContentType(contentType);
        message.setContent(fileName);
        message.setFileUrl(fileUrl);
        message.setSentAt(LocalDateTime.now());
        
        // 保存消息
        messageMapper.insert(message);
        log.info("群聊文件消息保存成功，消息ID: {}, 文件URL: {}", message.getId(), message.getFileUrl());
        
        // 获取所有群成员的ID
        List<String> memberIds = groupService.getGroupMemberIds(groupId);
        
        // 更新所有群成员的会话列表
        for (String memberId : memberIds) {
            conversationService.updateGroupConversation(memberId, groupId, message.getId());
        }
        
        // 确保发送者的会话也被更新（如果不在memberIds中）
        if (!memberIds.contains(senderId)) {
            conversationService.updateGroupConversation(senderId, groupId, message.getId());
        }
        
        // 通过Netty WebSocket推送消息给群组成员
        NettyWebSocketServer.sendGroupMessage(message);
        
        return message;
    }
    
    @Override
    public List<Message> getGroupMessageHistory(String currentUserId, String groupId, String lastMessageId, Integer limit) {
        if (limit == null || limit <= 0) {
            limit = 20; // 默认每页20条
        }
        
        // 检查用户是否为群成员
        if (!groupService.isGroupMember(currentUserId, groupId)) {
            throw new IllegalArgumentException("您不是该群组成员，无法查看消息");
        }
        
        LambdaQueryWrapper<Message> queryWrapper = new LambdaQueryWrapper<>();
        
        // 构建查询条件：group_id = groupId
        queryWrapper.eq(Message::getGroupId, groupId);
        
        // 分页条件
        if (lastMessageId != null){
            // 获取上一页最后一条消息的发送时间
            Message lastMessage = messageMapper.selectById(lastMessageId);
            if (lastMessage != null) {
                queryWrapper.lt(Message::getSentAt, lastMessage.getSentAt());
            }
        }
        
        // 按发送时间倒序排序
        queryWrapper.orderByDesc(Message::getSentAt);
        
        // 限制返回条数
        queryWrapper.last("LIMIT " + limit);
        
        return messageMapper.selectList(queryWrapper);
    }
}
