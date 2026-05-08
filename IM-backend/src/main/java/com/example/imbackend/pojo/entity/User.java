package com.example.imbackend.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 用户实体类
 */
@Data
@TableName("users")
public class User {
    /**
     * 用户ID（雪花算法生成，以字符串形式存储，避免JavaScript精度丢失）
     */
    @TableId(type = IdType.ASSIGN_ID, value = "id")
    private String id;

    /**
     * 用户名（用于登录）
     */
    private String username;

    /**
     * 密码哈希值
     */
    private String passwordHash;

    /**
     * 邮箱
     */
    private String email;

    /**
     * 昵称
     */
    private String nickname;

    /**
     * 头像URL
     */
    private String avatarUrl;

    /**
     * 个人简介
     */
    private String bio;

    /**
     * 性别
     */
    private String gender;

    /**
     * 创建时间
     */
    private LocalDateTime createdAt;

    /**
     * 更新时间
     */
    private LocalDateTime updatedAt;
}