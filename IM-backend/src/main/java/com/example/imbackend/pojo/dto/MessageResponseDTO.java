package com.example.imbackend.pojo.dto;

import lombok.Data;
import lombok.Builder;

import java.time.LocalDateTime;

/**
 * 消息响应DTO
 */
@Data
@Builder
public class MessageResponseDTO {
    /**
     * 消息ID
     */
    private String id;
    
    /**
     * 发送者用户ID
     */
    private String senderId;
    
    /**
     * 发送者用户名
     */
    private String senderUsername;
    
    /**
     * 发送者昵称
     */
    private String senderNickname;
    
    /**
     * 发送者头像URL
     */
    private String senderAvatarUrl;
    
    /**
     * 接收者用户ID（私聊）
     */
    private String receiverId;
    
    /**
     * 群组ID（群聊）
     */
    private String groupId;
    
    /**
     * 消息内容类型
     */
    private String contentType;
    
    /**
     * 文本内容
     */
    private String content;
    
    /**
     * 文件/图片/音视频URL
     */
    private String fileUrl;
    
    /**
     * 发送时间
     */
    private LocalDateTime sentAt;
}
