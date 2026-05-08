package com.example.imbackend.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 动态实体类
 */
@Data
@TableName("moments")
public class Moment {
    /**
     * 动态ID（雪花算法生成）
     */
    @TableId(type = IdType.ASSIGN_ID)
    private String id;

    /**
     * 发布者用户ID
     */
    private String userId;

    /**
     * 动态文本内容
     */
    private String content;

    /**
     * 图片URL列表（JSON数组）
     */
    private String imageUrls;

    /**
     * 可见范围（public:公开, friends:好友可见, private:仅自己可见）
     */
    private String visibility;

    /**
     * 发布时间
     */
    private LocalDateTime createdAt;
}
