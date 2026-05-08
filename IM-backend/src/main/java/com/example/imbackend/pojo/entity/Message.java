package com.example.imbackend.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 消息实体类
 */
@Data
@TableName("messages")
public class Message {
    /**
     * 消息ID（雪花算法生成）
     */
    @TableId(type = IdType.ASSIGN_ID)
    private String id;

    /**
     * 发送者用户ID
     */
    private String senderId;

    /**
     * 接收者用户ID（私聊）
     */
    private String receiverId;

    /**
     * 接收群组ID（群聊）
     */
    private String groupId;

    /**
     * 消息内容类型：text（文本）, file（文件）, image（图片）, audio（音频）, video（视频）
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
