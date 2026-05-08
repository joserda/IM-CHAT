package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.Result;
import com.example.imbackend.pojo.entity.Friendship;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.service.FriendshipService;
import com.example.imbackend.service.FriendRequestMessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 好友关系控制器
 */
@RestController
@RequestMapping("/friendships")
@RequiredArgsConstructor
public class FriendshipController {

    private final FriendshipService friendshipService;
    private final FriendRequestMessageService friendRequestMessageService;

    /**
     * 搜索用户
     */
    @GetMapping("/search")
    public Result<List<User>> searchUsers(@RequestParam String keyword) {
        String currentUserId = StpUtil.getLoginIdAsString();
        List<User> users = friendshipService.searchUsers(keyword, currentUserId);
        return Result.success(users);
    }

    /**
     * 发送好友请求
     */
    @PostMapping("/request")
    public Result<Friendship> sendFriendRequest(@RequestBody Map<String, Object> params) {
        String currentUserId = StpUtil.getLoginIdAsString();
        // targetUserId: 目标用户ID，即要添加的好友的用户ID
        String targetUserId = params.get("targetUserId").toString();
        // message: 好友请求附带的消息
        String message = params.get("message") != null ? params.get("message").toString() : "";
        
        // 先创建好友请求
        Friendship friendship = friendshipService.sendFriendRequest(currentUserId, targetUserId);
        
        // 如果有消息，则保存到Redis
        if (message != null && !message.isEmpty()) {
            friendRequestMessageService.saveRequestMessage(friendship.getId(), message);
        }
        
        return Result.success(friendship);
    }

    /**
     * 处理好友请求
     */
    @PostMapping("/handle")
    public Result<Friendship> handleFriendRequest(@RequestBody Map<String, Object> params) {
        String currentUserId = StpUtil.getLoginIdAsString();
        // requestId: 好友请求ID
        String requestId = params.get("requestId").toString();
        // action: 处理动作，类型为String，可能的值: accept（接受）, reject（拒绝）
        String action = params.get("action").toString();
        
        // 处理好友请求
        Friendship friendship = friendshipService.handleFriendRequest(requestId, action, currentUserId);
        
        // 处理完成后，删除Redis中的请求消息
        friendRequestMessageService.deleteRequestMessage(requestId);
        
        return Result.success(friendship);
    }

    /**
     * 获取好友列表
     */
    @GetMapping("/list")
    public Result<List<User>> getFriendList() {
        String currentUserId = StpUtil.getLoginIdAsString();
        List<User> friends = friendshipService.getFriendList(currentUserId);
        return Result.success(friends);
    }

    /**
     * 获取好友请求列表
     */
    @GetMapping("/requests")
    public Result<List<Friendship>> getFriendRequests() {
        String currentUserId = StpUtil.getLoginIdAsString();
        List<Friendship> requests = friendshipService.getFriendRequests(currentUserId);
        
        // 为每个请求添加附带消息信息
        for (Friendship request : requests) {
            String message = friendRequestMessageService.getRequestMessage(request.getId());
            // 因为Friendship实体类中没有message字段，我们可以通过TransientProperty或设置特殊标志
            // 这里我们假设Friendship类中有一个transient字段message，通过getter/setter访问
            // 如果没有，需要修改Friendship实体类添加该字段
            if (message != null) {
                request.setMessage(message);
            }
        }
        
        return Result.success(requests);
    }

    /**
     * 更新好友关系状态（屏蔽/删除）
     */
    @PostMapping("/update-status")
    public Result<Friendship> updateFriendshipStatus(@RequestBody Map<String, Object> params) {
        String currentUserId = StpUtil.getLoginIdAsString();
        // friendId: 好友用户ID
        String friendId = params.get("friendId").toString();
        // status: 好友关系状态，类型为String，可能的值: blocked（屏蔽）, deleted（删除）, normal（正常）
        String status = params.get("status") != null ? params.get("status").toString() : null;
        
        Friendship friendship = friendshipService.updateFriendshipStatus(currentUserId, friendId, status);
        return Result.success(friendship);
    }
}
