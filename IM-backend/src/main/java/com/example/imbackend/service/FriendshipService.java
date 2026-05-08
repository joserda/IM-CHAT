package com.example.imbackend.service;

import com.example.imbackend.pojo.entity.Friendship;
import com.example.imbackend.pojo.entity.User;

import java.util.List;

/**
 * 好友关系服务接口
 */
public interface FriendshipService {
    
    /**
     * 搜索用户
     * 
     * @param keyword 搜索关键词（用户名/邮箱）
     * @param currentUserId 当前用户ID
     * @return 用户列表
     */
    List<User> searchUsers(String keyword, String currentUserId);
    
    /**
     * 发送好友请求
     * 
     * @param currentUserId 当前用户ID
     * @param targetUserId 目标用户ID
     * @return 好友关系实体
     */
    Friendship sendFriendRequest(String currentUserId, String targetUserId);
    
    /**
     * 处理好友请求
     * 
     * @param requestId 请求ID
     * @param action 处理结果（accept/reject）
     * @param currentUserId 当前用户ID
     * @return 处理后的好友关系实体（如果接受）
     */
    Friendship handleFriendRequest(String requestId, String action, String currentUserId);
    
    /**
     * 获取好友列表
     * 
     * @param userId 用户ID
     * @return 好友用户列表
     */
    List<User> getFriendList(String userId);
    
    /**
     * 获取好友请求列表
     * 
     * @param userId 用户ID
     * @return 好友请求列表
     */
    List<Friendship> getFriendRequests(String userId);
    
    /**
     * 更新好友关系状态
     * 
     * @param currentUserId 当前用户ID
     * @param friendId 好友用户ID
     * @param status 目标状态（blocked 或 null 表示删除）
     * @return 更新后的好友关系实体（如果删除则返回null）
     */
    Friendship updateFriendshipStatus(String currentUserId, String friendId, String status);
}
