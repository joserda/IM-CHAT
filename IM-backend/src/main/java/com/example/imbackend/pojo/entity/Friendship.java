package com.example.imbackend.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 好友关系实体类
 */
@Data
@TableName("friendships")
public class Friendship {
    /**
     * 关系ID（雪花算法生成，以字符串形式存储，避免JavaScript精度丢失）
     */
    @TableId(type = IdType.ASSIGN_ID, value = "id")
    private String id;

    /**
     * 用户1的ID（较小的ID）
     */
    private String userId1;

    /**
     * 用户2的ID（较大的ID）
     */
    private String userId2;

    /**
     * 关系状态：pending（待接受）, accepted（已接受）, blocked（已屏蔽）
     */
    private String status;

    /**
     * 创建时间
     */
    private LocalDateTime createdAt;
    
    /**
     * 好友请求附带消息
     * transient: 不映射到数据库字段
     */
    @TableField(exist = false)
    private String message;
    
    /**
     * 发送者昵称/用户名（非数据库字段，用于前端显示）
     */
    @TableField(exist = false)
    private String senderUsername;
    
    /**
     * 发送者昵称（非数据库字段，用于前端显示）
     */
    @TableField(exist = false)
    private String senderNickname;
    
    /**
     * 发送者头像URL（非数据库字段，用于前端显示）
     */
    @TableField(exist = false)
    private String senderAvatarUrl;
}
