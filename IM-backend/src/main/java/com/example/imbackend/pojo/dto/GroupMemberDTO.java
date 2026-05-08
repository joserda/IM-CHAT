package com.example.imbackend.pojo.dto;

import com.example.imbackend.pojo.entity.GroupMember;
import com.example.imbackend.pojo.entity.User;
import lombok.Data;
import lombok.Builder;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * 群组成员DTO，包含用户信息和角色
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupMemberDTO {
    /**
     * 用户ID
     */
    private String userId;
    
    /**
     * 用户名
     */
    private String username;
    
    /**
     * 用户昵称
     */
    private String nickname;
    
    /**
     * 用户头像URL
     */
    private String avatarUrl;
    
    /**
     * 成员角色：owner(群主), admin(管理员), member(普通成员)
     */
    private String role;
    
    /**
     * 从用户对象和群成员对象构建DTO
     */
    public static GroupMemberDTO fromUserAndMember(User user, GroupMember member) {
        return GroupMemberDTO.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .nickname(user.getNickname())
                .avatarUrl(user.getAvatarUrl())
                .role(member.getRole())
                .build();
    }
} 