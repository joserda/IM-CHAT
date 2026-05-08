package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.Result;
import com.example.imbackend.service.GroupService;
import com.example.imbackend.service.OssService;
import com.example.imbackend.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * 头像上传控制器
 */
@Slf4j
@RestController
@RequestMapping("/avatar")
@RequiredArgsConstructor
public class AvatarController {
    
    private final OssService ossService;
    private final UserService userService;
    private final GroupService groupService;
    
    /**
     * 上传用户头像
     */
    @PostMapping("/user")
    public Result<String> uploadUserAvatar(@RequestParam("file") MultipartFile file) {
        // 获取当前登录用户ID
        String userId = StpUtil.getLoginIdAsString();
        log.info("用户{}上传头像", userId);
        
        try {
            // 上传头像到OSS
            String avatarUrl = ossService.uploadAvatar(userId, file);
            
            // 更新用户头像URL
            userService.updateAvatar(userId, avatarUrl);
            
            return Result.success(avatarUrl);
        } catch (Exception e) {
            log.error("上传用户头像失败", e);
            return Result.failed("上传头像失败: " + e.getMessage());
        }
    }
    
    /**
     * 上传群组头像
     */
    @PostMapping("/group/{groupId}")
    public Result<String> uploadGroupAvatar(@PathVariable String groupId, @RequestParam("file") MultipartFile file) {
        // 获取当前登录用户ID
        String userId = StpUtil.getLoginIdAsString();
        log.info("用户{}为群组{}上传头像", userId, groupId);
        
        try {
            // 上传头像到OSS
            String avatarUrl = ossService.uploadGroupAvatar(groupId, file);
            
            // 更新群组头像URL
            groupService.updateGroupAvatar(groupId, avatarUrl);
            
            return Result.success(avatarUrl);
        } catch (Exception e) {
            log.error("上传群组头像失败", e);
            return Result.failed("上传头像失败: " + e.getMessage());
        }
    }
} 