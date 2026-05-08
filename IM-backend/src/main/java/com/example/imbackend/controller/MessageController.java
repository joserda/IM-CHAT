package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.ApiResponse;
import com.example.imbackend.pojo.dto.PrivateMessageSendDTO;
import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.service.MessageReadService;
import com.example.imbackend.service.MessageService;
import com.example.imbackend.service.OssService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * 消息控制器
 */
@Slf4j
@RestController
@RequestMapping("/messages")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService messageService;
    private final MessageReadService messageReadService;
    private final OssService ossService;

    /**
     * 发送私聊消息
     */
    @PostMapping("/private")
    public ApiResponse<Message> sendPrivateMessage(@RequestBody PrivateMessageSendDTO dto) {
        String currentUserId = StpUtil.getLoginIdAsString();
        Message message = messageService.sendPrivateMessage(currentUserId, dto.getReceiverId(), dto.getContent(), dto.getContentType());
        return ApiResponse.success(message);
    }

    /**
     * 上传并发送私聊文件消息
     */
    @PostMapping("/private/file")
    public ApiResponse<Message> sendPrivateFileMessage(
            @RequestParam String receiverId,
            @RequestParam(required = false) String fileName,
            @RequestParam("file") MultipartFile file) {
        
        String currentUserId = StpUtil.getLoginIdAsString();
        log.info("开始处理私聊文件上传，发送者：{}，接收者：{}, 文件名：{}，文件大小：{}，文件类型：{}", 
                currentUserId, receiverId, file.getOriginalFilename(), file.getSize(), file.getContentType());
        
        try {
            // 验证文件不为空
            if (file.isEmpty()) {
                log.error("文件为空");
                return ApiResponse.error(400, "上传的文件为空");
            }
            
            // 1. 上传文件到OSS - 使用专门的私聊文件上传方法
            String fileUrl = ossService.uploadPrivateChatFile(currentUserId, receiverId, file);
            if (fileUrl == null || fileUrl.trim().isEmpty()) {
                log.error("文件URL为空，上传可能失败");
                return ApiResponse.error(500, "文件上传失败，未能获取有效的文件URL");
            }
            log.info("私聊文件上传成功, URL: {}", fileUrl);
            
            // 2. 确定消息内容类型
            String contentType = determineContentType(file);
            log.info("文件内容类型: {}", contentType);
            
            // 3. 发送消息
            String content = fileName != null ? fileName : file.getOriginalFilename();
            Message message = messageService.sendPrivateFileMessage(currentUserId, receiverId, content, contentType, fileUrl);
            log.info("发送私聊文件消息成功, 消息ID: {}, 文件URL: {}", message.getId(), message.getFileUrl());
            
            return ApiResponse.success(message);
        } catch (Exception e) {
            log.error("私聊文件消息发送失败", e);
            return ApiResponse.error(500, "文件消息发送失败: " + e.getMessage());
        }
    }
    
    /**
     * 上传并发送群聊文件消息
     */
    @PostMapping("/group/file")
    public ApiResponse<Message> sendGroupFileMessage(
            @RequestParam String groupId,
            @RequestParam(required = false) String fileName,
            @RequestParam("file") MultipartFile file) {
        
        String currentUserId = StpUtil.getLoginIdAsString();
        log.info("开始处理群聊文件上传，发送者：{}，群组：{}, 文件名：{}，文件大小：{}，文件类型：{}", 
                currentUserId, groupId, file.getOriginalFilename(), file.getSize(), file.getContentType());
        
        try {
            // 验证文件不为空
            if (file.isEmpty()) {
                log.error("文件为空");
                return ApiResponse.error(400, "上传的文件为空");
            }
            
            // 1. 上传文件到OSS - 使用专门的群聊文件上传方法
            String fileUrl = ossService.uploadGroupChatFile(currentUserId, groupId, file);
            if (fileUrl == null || fileUrl.trim().isEmpty()) {
                log.error("文件URL为空，上传可能失败");
                return ApiResponse.error(500, "文件上传失败，未能获取有效的文件URL");
            }
            log.info("群聊文件上传成功, URL: {}", fileUrl);
            
            // 2. 确定消息内容类型
            String contentType = determineContentType(file);
            log.info("文件内容类型: {}", contentType);
            
            // 3. 发送消息
            String content = fileName != null ? fileName : file.getOriginalFilename();
            Message message = messageService.sendGroupFileMessage(currentUserId, groupId, content, contentType, fileUrl);
            log.info("发送群聊文件消息成功, 消息ID: {}, 文件URL: {}", message.getId(), message.getFileUrl());
            
            return ApiResponse.success(message);
        } catch (Exception e) {
            log.error("群聊文件消息发送失败", e);
            return ApiResponse.error(500, "文件消息发送失败: " + e.getMessage());
        }
    }

    /**
     * 获取私聊消息记录
     */
    @GetMapping("/private/history")
    public ApiResponse<List<Message>> getPrivateMessageHistory(
            @RequestParam String otherUserId,
            @RequestParam(required = false) String lastMessageId,
            @RequestParam(required = false, defaultValue = "20") Integer limit) {

        String currentUserId = StpUtil.getLoginIdAsString();
        List<Message> messages = messageService.getPrivateMessageHistory(currentUserId, otherUserId, lastMessageId, limit);
        return ApiResponse.success(messages);
    }
    
    /**
     * 标记私聊消息为已读
     */
    @PostMapping("/private/read")
    public ApiResponse<Integer> markPrivateMessagesAsRead(@RequestParam String otherUserId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        int count = messageReadService.markPrivateMessagesAsRead(currentUserId, otherUserId);
        return ApiResponse.success(count);
    }
    
    /**
     * 标记群聊消息为已读
     */
    @PostMapping("/group/read")
    public ApiResponse<Integer> markGroupMessagesAsRead(@RequestParam String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        int count = messageReadService.markGroupMessagesAsRead(currentUserId, groupId);
        return ApiResponse.success(count);
    }
    
    /**
     * 获取与某用户的未读私聊消息数量
     */
    @GetMapping("/private/unread/count")
    public ApiResponse<Integer> getUnreadPrivateMessageCount(@RequestParam String otherUserId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        int count = messageReadService.getUnreadPrivateMessageCount(currentUserId, otherUserId);
        return ApiResponse.success(count);
    }
    
    /**
     * 获取群聊的未读消息数量
     */
    @GetMapping("/group/unread/count")
    public ApiResponse<Integer> getUnreadGroupMessageCount(@RequestParam String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        int count = messageReadService.getUnreadGroupMessageCount(currentUserId, groupId);
        return ApiResponse.success(count);
    }
    
    /**
     * 获取所有未读私聊消息数量
     */
    @GetMapping("/private/unread/all")
    public ApiResponse<Map<String, Integer>> getAllUnreadPrivateMessageCounts() {
        String currentUserId = StpUtil.getLoginIdAsString();
        Map<String, Integer> counts = messageReadService.getAllUnreadPrivateMessageCounts(currentUserId);
        return ApiResponse.success(counts);
    }
    
    /**
     * 获取所有未读群聊消息数量
     */
    @GetMapping("/group/unread/all")
    public ApiResponse<Map<String, Integer>> getAllUnreadGroupMessageCounts() {
        String currentUserId = StpUtil.getLoginIdAsString();
        Map<String, Integer> counts = messageReadService.getAllUnreadGroupMessageCounts(currentUserId);
        return ApiResponse.success(counts);
    }
    
    /**
     * 获取总未读消息数量
     */
    @GetMapping("/unread/total")
    public ApiResponse<Integer> getTotalUnreadMessageCount() {
        String currentUserId = StpUtil.getLoginIdAsString();
        int count = messageReadService.getTotalUnreadMessageCount(currentUserId);
        return ApiResponse.success(count);
    }
    
    /**
     * 根据文件类型确定消息内容类型
     */
    private String determineContentType(MultipartFile file) {
        String contentType = file.getContentType();
        if (contentType == null) {
            return "file"; // 默认为普通文件
        }
        
        if (contentType.startsWith("image/")) {
            return "image";
        } else if (contentType.startsWith("audio/")) {
            return "audio";
        } else if (contentType.startsWith("video/")) {
            return "video";
        } else {
            return "file";
        }
    }
}
