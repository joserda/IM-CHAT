package com.example.imbackend.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 动态点赞实体类
 */
@Data
@TableName("moment_likes")
public class MomentLike {
    /**
     * 点赞ID（雪花算法生成）
     */
    @TableId(type = IdType.ASSIGN_ID)
    private String id;

    /**
     * 动态ID
     */
    private String momentId;

    /**
     * 点赞者用户ID
     */
    private String userId;

    /**
     * 点赞时间
     */
    private LocalDateTime createdAt;
}
