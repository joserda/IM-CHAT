package com.example.imbackend.pojo.dto;

import lombok.Builder;
import lombok.Data;

/**
 * 用户登录响应DTO
 */
@Data
@Builder
public class LoginResponse {
    /**
     * JWT Token
     */
    private String token;

    /**
     * 用户信息
     */
    private UserInfo user;

    /**
     * 用户基本信息DTO
     */
    @Data
    @Builder
    public static class UserInfo {
        /**
         * 用户ID
         */
        private String id;

        /**
         * 用户名
         */
        private String username;

        /**
         * 昵称
         */
        private String nickname;

        /**
         * 头像URL
         */
        private String avatarUrl;
    }
}