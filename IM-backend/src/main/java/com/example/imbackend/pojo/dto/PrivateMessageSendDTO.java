package com.example.imbackend.pojo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 发送私聊消息请求DTO
 */
@Data
public class PrivateMessageSendDTO {
    /**
     * 接收者ID
     */
    @NotNull(message = "接收者ID不能为空")
    private String receiverId;
    
    /**
     * 消息内容
     */
    @NotBlank(message = "消息内容不能为空")
    private String content;
    
    /**
     * 消息类型
     * 可能的值: text, image, voice, video, file等
     */
    @NotBlank(message = "消息类型不能为空")
    private String contentType;
} 