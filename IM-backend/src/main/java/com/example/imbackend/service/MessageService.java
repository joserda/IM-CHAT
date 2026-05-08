package com.example.imbackend.service;

import com.example.imbackend.pojo.entity.Message;

import java.util.List;

/**
 * 消息服务接口
 */
public interface MessageService {
    
    /**
     * 发送私聊消息
     * 
     * @param senderId 发送者ID
     * @param receiverId 接收者ID
     * @param content 消息内容
     * @param contentType 消息类型
     * @return 消息对象
     */
    Message sendPrivateMessage(String senderId, String receiverId, String content, String contentType);
    
    /**
     * 发送私聊文件消息
     * 
     * @param senderId 发送者ID
     * @param receiverId 接收者ID
     * @param fileName 文件名
     * @param contentType 消息类型(image/audio/video/file)
     * @param fileUrl 文件URL
     * @return 消息对象
     */
    Message sendPrivateFileMessage(String senderId, String receiverId, String fileName, String contentType, String fileUrl);
    
    /**
     * 发送群聊消息
     * 
     * @param senderId 发送者ID
     * @param groupId 群组ID
     * @param content 消息内容
     * @param contentType 消息类型
     * @return 消息对象
     */
    Message sendGroupMessage(String senderId, String groupId, String content, String contentType);
    
    /**
     * 发送群聊文件消息
     * 
     * @param senderId 发送者ID
     * @param groupId 群组ID
     * @param fileName 文件名
     * @param contentType 消息类型(image/audio/video/file)
     * @param fileUrl 文件URL
     * @return 消息对象
     */
    Message sendGroupFileMessage(String senderId, String groupId, String fileName, String contentType, String fileUrl);
    
    /**
     * 获取私聊消息历史
     * 
     * @param currentUserId 当前用户ID
     * @param otherUserId 对方用户ID
     * @param lastMessageId 最后一条消息ID（用于分页）
     * @param limit 每页数量
     * @return 消息列表
     */
    List<Message> getPrivateMessageHistory(String currentUserId, String otherUserId, String lastMessageId, Integer limit);
    
    /**
     * 获取群聊消息历史
     * 
     * @param currentUserId 当前用户ID
     * @param groupId 群组ID
     * @param lastMessageId 最后一条消息ID（用于分页）
     * @param limit 每页数量
     * @return 消息列表
     */
    List<Message> getGroupMessageHistory(String currentUserId, String groupId, String lastMessageId, Integer limit);
}
