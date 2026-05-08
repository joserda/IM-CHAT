package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.Result;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * 用户控制器
 */
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Slf4j
public class UserController {

    private final UserService userService;
    private final AvatarController avatarController;

    /**
     * 获取当前登录用户信息
     */
    @GetMapping("/current")
    public Result<User> getCurrentUser() {
        // 获取当前登录用户ID
        String userId = StpUtil.getLoginIdAsString();
        // 获取用户信息
        User user = userService.getUserById(userId);
        // 返回用户信息（密码字段会被自动忽略，因为User实体类中密码字段有@JsonIgnore注解）
        return Result.success(user);
    }

    /**
     * 根据ID获取用户信息
     */
    @GetMapping("/{userId}")
    public Result<User> getUserById(@PathVariable String userId) {
        User user = userService.getUserById(userId);
        return Result.success(user);
    }

    /**
     * 更新用户信息
     */
    @PutMapping("/update")
    public Result<User> updateUserInfo(@RequestBody User user) {
        // 获取当前登录用户ID
        String userId = StpUtil.getLoginIdAsString();
        // 设置用户ID，确保只能更新自己的信息
        user.setId(userId);
        // 更新用户信息
        User updatedUser = userService.updateUserInfo(user);
        return Result.success(updatedUser);
    }

    /**
     * 更新用户头像
     */
    @PostMapping("/avatar")
    public Result<String> updateAvatar(@RequestParam("file") MultipartFile file) {
        String userId = StpUtil.getLoginIdAsString();
        return Result.success(userService.updateAvatar(userId, file));
    }
    
    /**
     * 修改用户密码
     */
    @PutMapping("/password")
    public Result<Void> updatePassword(@RequestBody Map<String, String> params) {
        String userId = StpUtil.getLoginIdAsString();
        String oldPassword = params.get("oldPassword");
        String newPassword = params.get("newPassword");
        
        if (oldPassword == null || oldPassword.trim().isEmpty()) {
            return Result.paramError("原密码不能为空");
        }
        
        if (newPassword == null || newPassword.trim().isEmpty()) {
            return Result.paramError("新密码不能为空");
        }
        
        // 验证新密码格式
        String passwordRegex = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[a-zA-Z\\d]{6,20}$";
        if (!newPassword.matches(passwordRegex)) {
            return Result.paramError("密码必须包含大小写字母和数字，长度6-20位");
        }
        
        try {
            userService.updatePassword(userId, oldPassword, newPassword);
            return Result.success(null, "密码修改成功");
        } catch (IllegalArgumentException e) {
            return Result.error(e.getMessage());
        } catch (Exception e) {
            log.error("修改密码失败", e);
            return Result.error("修改密码失败，请稍后重试");
        }
    }
}
