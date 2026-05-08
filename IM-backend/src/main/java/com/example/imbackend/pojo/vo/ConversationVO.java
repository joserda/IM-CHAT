package com.example.imbackend.pojo.vo;

import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.pojo.entity.Group;
import lombok.Data;
import lombok.Builder;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

/**
 * 会话VO类
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConversationVO {
    /**
     * 会话类型，"private"或"group"
     */
    private String type;
    
    /**
     * 目标ID，私聊为用户ID，群聊为群组ID
     */
    private String targetId;
    
    /**
     * 会话名称，私聊为用户昵称，群聊为群组名称
     */
    private String name;
    
    /**
     * 头像URL
     */
    private String avatar;
    
    /**
     * 最后一条消息
     */
    private Message lastMessage;
    
    /**
     * 未读消息数量
     */
    private Integer unreadCount;
    
    /**
     * 从用户信息创建私聊会话
     */
    public static ConversationVO fromUser(User user, Message lastMessage, Integer unreadCount) {
        return ConversationVO.builder()
                .type("private")
                .targetId(user.getId())
                .name(user.getNickname() != null ? user.getNickname() : user.getUsername())
                .avatar(user.getAvatarUrl())
                .lastMessage(lastMessage)
                .unreadCount(unreadCount)
                .build();
    }
    
    /**
     * 从群组信息创建群聊会话
     */
    public static ConversationVO fromGroup(Group group, Message lastMessage, Integer unreadCount) {
        return ConversationVO.builder()
                .type("group")
                .targetId(group.getId())
                .name(group.getName())
                .avatar(group.getAvatarUrl())
                .lastMessage(lastMessage)
                .unreadCount(unreadCount)
                .build();
    }
} 