package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.Result;
import com.example.imbackend.pojo.dto.LoginRequest;
import com.example.imbackend.pojo.dto.LoginResponse;
import com.example.imbackend.pojo.dto.RegisterRequest;
import com.example.imbackend.pojo.dto.ResetPasswordRequest;
import com.example.imbackend.service.EmailService;
import com.example.imbackend.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * 认证控制器
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final EmailService emailService;
    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    /**
     * 用户注册
     */
    @PostMapping("/register")
    public Result<Void> register(@RequestBody RegisterRequest request) {
        userService.register(request);
        return Result.success();
    }

    /**
     * 用户登录
     */
    @PostMapping("/login")
    public Result<LoginResponse> login(@RequestBody LoginRequest request) {
        return Result.success(userService.login(request));
    }

    /**
     * 用户登出
     */
    @PostMapping("/logout")
    public Result<Void> logout() {
        StpUtil.logout();
        return Result.success();
    }

    /**
     * 请求邮箱验证码
     */
    @PostMapping("/request-email-code")
    public Result<Void> requestEmailCode(@RequestParam @Email(message = "邮箱格式不正确") String email) {
        // 检查邮箱是否已被注册(可选)，用户可能是已注册用户请求验证码进行登录
        emailService.sendVerificationCode(email);
        return Result.success(null, "验证码已发送");
    }

    /**
     * 使用邮箱验证码登录
     */
    @PostMapping("/login-with-code")
    public Result<LoginResponse> loginWithCode(
            @RequestParam @Email(message = "邮箱格式不正确") String email,
            @RequestParam @NotBlank(message = "验证码不能为空") String code) {
        return Result.success(userService.loginWithEmailCode(email, code));
    }
    
    /**
     * 验证邮箱验证码
     */
    @PostMapping("/verify-code")
    public Result<Boolean> verifyCode(
            @RequestParam @Email(message = "邮箱格式不正确") String email,
            @RequestParam @NotBlank(message = "验证码不能为空") String code) {
        // 使用不删除验证码的方法，确保后续重置密码时验证码仍然有效
        boolean isValid = emailService.verifyCodeNoDelete(email, code);
        if (!isValid) {
            return Result.error("验证码无效或已过期");
        }
        log.info("验证码验证成功(不删除): {}", email);
        return Result.success(true, "验证码验证成功");
    }
    
    /**
     * 重置密码
     */
    @PostMapping("/reset-password")
    public Result<Void> resetPassword(@RequestBody ResetPasswordRequest request) {
        try {
            userService.resetPasswordWithCode(request.getEmail(), request.getCode(), request.getNewPassword());
            return Result.success(null, "密码重置成功");
        } catch (IllegalArgumentException e) {
            // 返回具体的错误信息
            return Result.error(e.getMessage());
        } catch (Exception e) {
            // 记录未预期的错误
            log.error("重置密码时发生错误: ", e);
            return Result.error("密码重置失败，请稍后重试");
        }
    }
}