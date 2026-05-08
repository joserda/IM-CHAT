package com.example.imbackend.pojo.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 用户登录请求DTO
 */
@Data
public class LoginRequest {
    /**
     * 登录标识（用户名或邮箱）
     */
    @NotBlank(message = "登录标识不能为空")
    private String loginIdentifier;

    /**
     * 密码
     */
    @NotBlank(message = "密码不能为空")
    private String password;
}