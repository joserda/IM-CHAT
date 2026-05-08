package com.example.imbackend.pojo.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 群组成员实体类
 */
@Data
@TableName("group_members")
public class GroupMember {
    /**
     * 成员关系ID（雪花算法生成）
     */
    @TableId(type = IdType.ASSIGN_ID)
    private String id;

    /**
     * 群组ID
     */
    private String groupId;

    /**
     * 用户ID
     */
    private String userId;

    /**
     * 成员角色：
     * - owner（群主）
     * - admin（管理员）
     * - member（普通成员）
     */
    private String role;

    /**
     * 加入时间
     */
    private LocalDateTime joinedAt;
}
