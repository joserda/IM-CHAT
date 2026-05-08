package com.example.imbackend.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.imbackend.pojo.entity.Friendship;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.mapper.FriendshipMapper;
import com.example.imbackend.mapper.UserMapper;
import com.example.imbackend.service.FriendshipService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 好友关系服务实现类
 */
@Service
@RequiredArgsConstructor
public class FriendshipServiceImpl implements FriendshipService {

    private final FriendshipMapper friendshipMapper;
    private final UserMapper userMapper;

    @Override
    public List<User> searchUsers(String keyword, String currentUserId) {
        // 模糊查询用户名或邮箱匹配的用户
        LambdaQueryWrapper<User> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.like(User::getUsername, keyword)
                .or()
                .like(User::getEmail, keyword)
                .ne(User::getId, currentUserId); // 排除自己
        
        return userMapper.selectList(queryWrapper);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Friendship sendFriendRequest(String currentUserId, String targetUserId) {
        // 检查用户是否存在
        User targetUser = userMapper.selectById(targetUserId);
        if (targetUser == null) {
            throw new IllegalArgumentException("目标用户不存在");
        }
        
        // 检查是否已经是好友
        Friendship existingFriendship = findFriendship(currentUserId, targetUserId);
        if (existingFriendship != null) {
            if ("accepted".equals(existingFriendship.getStatus())) {
                throw new IllegalArgumentException("已经是好友关系");
            } else if ("pending".equals(existingFriendship.getStatus())) {
                throw new IllegalArgumentException("好友请求已发送，等待对方接受");
            } else if ("blocked".equals(existingFriendship.getStatus())) {
                throw new IllegalArgumentException("无法添加该用户为好友");
            }
        }
        
        // 创建好友请求
        Friendship friendship = new Friendship();
        
        // 确保 userId1 < userId2 (比较字符串以保持一致性)
        if (currentUserId.compareTo(targetUserId) < 0) {
            friendship.setUserId1(currentUserId);
            friendship.setUserId2(targetUserId);
        } else {
            friendship.setUserId1(targetUserId);
            friendship.setUserId2(currentUserId);
        }
        
        friendship.setStatus("pending");
        friendshipMapper.insert(friendship);
        
        return friendship;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Friendship handleFriendRequest(String requestId, String action, String currentUserId) {
        // 获取好友请求
        Friendship friendship = friendshipMapper.selectById(requestId);
        if (friendship == null) {
            throw new IllegalArgumentException("好友请求不存在");
        }
        
        // 检查当前用户是否是请求的接收者
        if (!isRequestReceiver(friendship, currentUserId)) {
            throw new IllegalArgumentException("无权处理该好友请求");
        }
        
        // 处理请求
        if ("accept".equals(action)) {
            friendship.setStatus("accepted");
            friendshipMapper.updateById(friendship);
            return friendship;
        } else if ("reject".equals(action)) {
            // 拒绝请求，直接删除记录
            friendshipMapper.deleteById(requestId);
            return null;
        } else {
            throw new IllegalArgumentException("无效的处理操作");
        }
    }

    @Override
    public List<User> getFriendList(String userId) {
        List<Friendship> friendships = getFriendshipsByUserId(userId, "accepted");
        
        // 提取好友ID列表
        List<String> friendIds = new ArrayList<>();
        for (Friendship friendship : friendships) {
            if (friendship.getUserId1().equals(userId)) {
                friendIds.add(friendship.getUserId2());
            } else {
                friendIds.add(friendship.getUserId1());
            }
        }
        
        if (friendIds.isEmpty()) {
            return new ArrayList<>();
        }
        
        // 查询好友信息
        LambdaQueryWrapper<User> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.in(User::getId, friendIds);
        
        return userMapper.selectList(queryWrapper);
    }

    @Override
    public List<Friendship> getFriendRequests(String userId) {
        // 查询发送给当前用户的好友请求
        List<Friendship> requests = getFriendshipsByUserId(userId, "pending").stream()
                .filter(f -> isRequestReceiver(f, userId))
                .collect(Collectors.toList());
        
        // 为每个请求附加发送者信息
        for (Friendship request : requests) {
            // 获取发送者ID（userId1）
            String senderId = request.getUserId1();
            User sender = userMapper.selectById(senderId);
            if (sender != null) {
                request.setSenderUsername(sender.getUsername());
                request.setSenderNickname(sender.getNickname());
                request.setSenderAvatarUrl(sender.getAvatarUrl());
            }
        }
        
        return requests;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Friendship updateFriendshipStatus(String currentUserId, String friendId, String status) {
        // 查找好友关系
        Friendship friendship = findFriendship(currentUserId, friendId);
        if (friendship == null) {
            throw new IllegalArgumentException("好友关系不存在");
        }
        
        // 如果status为null，表示删除好友关系
        if (status == null) {
            friendshipMapper.deleteById(friendship.getId());
            return null;
        }
        
        // 更新好友关系状态
        if ("blocked".equals(status)) {
            friendship.setStatus(status);
            friendshipMapper.updateById(friendship);
            return friendship;
        } else {
            throw new IllegalArgumentException("不支持的好友关系状态");
        }
    }
    
    /**
     * 根据用户ID查找好友关系
     */
    private List<Friendship> getFriendshipsByUserId(String userId, String status) {
        LambdaQueryWrapper<Friendship> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Friendship::getUserId1, userId)
                .or()
                .eq(Friendship::getUserId2, userId);
        
        if (status != null) {
            queryWrapper.eq(Friendship::getStatus, status);
        }
        
        return friendshipMapper.selectList(queryWrapper);
    }
    
    /**
     * 查找两个用户之间的好友关系
     */
    private Friendship findFriendship(String userId1, String userId2) {
        // 确保 userId1 < userId2 (比较字符串以保持一致性)
        String smallerId = userId1.compareTo(userId2) < 0 ? userId1 : userId2;
        String largerId = userId1.compareTo(userId2) < 0 ? userId2 : userId1;
        
        LambdaQueryWrapper<Friendship> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(Friendship::getUserId1, smallerId)
                .eq(Friendship::getUserId2, largerId);
        
        return friendshipMapper.selectOne(queryWrapper);
    }
    
    /**
     * 判断用户是否是好友请求的接收者
     */
    private boolean isRequestReceiver(Friendship friendship, String userId) {
        // 由于我们保证 userId1 < userId2，所以请求发送者总是 userId1，接收者总是 userId2
        return friendship.getUserId2().equals(userId);
    }
}
