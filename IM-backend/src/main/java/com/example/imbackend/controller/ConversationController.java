package com.example.imbackend.controller;

import com.example.imbackend.common.ApiResponse;
import com.example.imbackend.service.ConversationService;
import com.example.imbackend.pojo.vo.ConversationVO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import cn.dev33.satoken.stp.StpUtil;

import java.util.List;
import java.util.Map;

/**
 * 会话控制器
 */
@RestController
@RequestMapping("/conversations")
public class ConversationController {

    @Autowired
    private ConversationService conversationService;
    
    /**
     * 获取用户的会话列表
     */
    @GetMapping
    public ApiResponse<List<ConversationVO>> getUserConversations() {
        String userId = StpUtil.getLoginIdAsString();
        List<ConversationVO> conversations = conversationService.getUserConversations(userId);
        return ApiResponse.success(conversations);
    }
    
    /**
     * 删除会话
     */
    @DeleteMapping("/{type}/{targetId}")
    public ApiResponse<Boolean> deleteConversation(
            @PathVariable("type") String type,
            @PathVariable("targetId") String targetId) {
        
        String userId = StpUtil.getLoginIdAsString();
        boolean success = conversationService.deleteConversation(userId, targetId, type);
        
        if (success) {
            return ApiResponse.success(true);
        } else {
            return ApiResponse.error("删除会话失败");
        }
    }
    
    /**
     * 标记会话为已读
     */
    @PutMapping("/{type}/{targetId}/read")
    public ApiResponse<Boolean> markConversationAsRead(
            @PathVariable("type") String type,
            @PathVariable("targetId") String targetId) {
        
        String userId = StpUtil.getLoginIdAsString();
        boolean success = conversationService.markConversationAsRead(userId, targetId, type);
        
        if (success) {
            return ApiResponse.success(true);
        } else {
            return ApiResponse.error("标记会话已读失败");
        }
    }
    
    /**
     * 创建或更新私聊会话
     */
    @PostMapping("/private")
    public ApiResponse<Boolean> updatePrivateConversation(@RequestBody Map<String, String> params) {
        String userId = StpUtil.getLoginIdAsString();
        String otherUserId = params.get("otherUserId");
        String lastMessageId = params.get("lastMessageId");
        
        if (otherUserId == null || lastMessageId == null) {
            return ApiResponse.error("参数不完整");
        }
        
        boolean success = conversationService.updatePrivateConversation(userId, otherUserId, lastMessageId);
        
        if (success) {
            return ApiResponse.success(true);
        } else {
            return ApiResponse.error("创建或更新私聊会话失败");
        }
    }
    
    /**
     * 创建或更新群聊会话
     */
    @PostMapping("/group")
    public ApiResponse<Boolean> updateGroupConversation(@RequestBody Map<String, String> params) {
        String userId = StpUtil.getLoginIdAsString();
        String groupId = params.get("groupId");
        String lastMessageId = params.get("lastMessageId");
        
        if (groupId == null || lastMessageId == null) {
            return ApiResponse.error("参数不完整");
        }
        
        boolean success = conversationService.updateGroupConversation(userId, groupId, lastMessageId);
        
        if (success) {
            return ApiResponse.success(true);
        } else {
            return ApiResponse.error("创建或更新群聊会话失败");
        }
    }
} 