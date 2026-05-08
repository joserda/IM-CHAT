package com.example.imbackend.service;

import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.pojo.dto.LoginRequest;
import com.example.imbackend.pojo.dto.LoginResponse;
import com.example.imbackend.pojo.dto.RegisterRequest;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 用户服务接口
 */
public interface UserService {
    /**
     * 用户注册
     *
     * @param request 注册请求
     */
    void register(RegisterRequest request);

    /**
     * 用户登录
     *
     * @param request 登录请求
     * @return 登录响应（包含token和用户信息）
     */
    LoginResponse login(LoginRequest request);

    /**
     * 根据ID获取用户信息
     *
     * @param userId 用户ID
     * @return 用户实体
     */
    User getUserById(String userId);

    /**
     * 根据用户名获取用户信息
     *
     * @param username 用户名
     * @return 用户实体
     */
    User getUserByUsername(String username);

    /**
     * 根据邮箱获取用户信息
     *
     * @param email 邮箱
     * @return 用户实体
     */
    User getUserByEmail(String email);

    /**
     * 使用邮箱验证码登录
     *
     * @param email 邮箱
     * @param code 验证码
     * @return 登录响应（包含token和用户信息）
     */
    LoginResponse loginWithEmailCode(String email, String code);

    /**
     * 验证邮箱验证码
     *
     * @param email 邮箱
     * @param code 验证码
     * @return 验证结果
     */
    boolean verifyEmailCode(String email, String code);

    /**
     * 使用验证码重置密码
     *
     * @param email 邮箱
     * @param code 验证码
     * @param newPassword 新密码
     */
    void resetPasswordWithCode(String email, String code, String newPassword);

    /**
     * 更新用户信息
     *
     * @param user 用户信息
     * @return 更新后的用户实体
     */
    User updateUserInfo(User user);

    /**
     * 更新用户头像
     * 注：此方法将修改为使用阿里云OSS存储头像文件
     *
     * @param userId 用户ID
     * @param file 头像文件
     * @return 头像URL (OSS访问地址)
     */
    String updateAvatar(String userId, MultipartFile file);

    /**
     * 更新用户头像URL
     *
     * @param userId 用户ID
     * @param avatarUrl 头像URL
     * @return 更新后的头像URL
     */
    String updateAvatar(String userId, String avatarUrl);

    /**
     * 更新用户密码
     *
     * @param userId 用户ID
     * @param oldPassword 旧密码
     * @param newPassword 新密码
     */
    void updatePassword(String userId, String oldPassword, String newPassword);

    /**
     * 更新用户信息
     *
     * @param user 用户实体
     */
    void updateUser(User user);

    /**
     * 搜索用户
     *
     * @param keyword 关键词
     * @return 用户列表
     */
    List<User> searchUsers(String keyword);
}