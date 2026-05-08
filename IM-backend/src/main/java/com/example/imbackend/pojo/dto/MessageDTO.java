package com.example.imbackend.pojo.dto;

import lombok.Data;

/**
 * 消息DTO
 */
@Data
public class MessageDTO {
    /**
     * 接收者用户ID（私聊）
     */
    private String receiverId;
    
    /**
     * 群组ID（群聊）
     */
    private String groupId;
    
    /**
     * 消息内容
     */
    private String content;
    
    /**
     * 消息内容类型：text（文本）, file（文件）, image（图片）, audio（音频）, video（视频）
     */
    private String contentType;
}
