package com.example.imbackend.service.impl;

import cn.dev33.satoken.secure.BCrypt;
import cn.dev33.satoken.stp.StpUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.imbackend.pojo.dto.LoginRequest;
import com.example.imbackend.pojo.dto.LoginResponse;
import com.example.imbackend.pojo.dto.RegisterRequest;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.mapper.UserMapper;
import com.example.imbackend.service.EmailService;
import com.example.imbackend.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * 用户服务实现
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserMapper userMapper;
    private final EmailService emailService;
    private final RedisTemplate<String, String> redisTemplate;
    
    // 邮箱验证码Redis前缀
    private static final String EMAIL_CODE_PREFIX = "verify_code:email:";
    // 邮箱验证码有效期（分钟）
    private static final int EMAIL_CODE_EXPIRE_MINUTES = 5;
    
    // 用户名正则表达式：4-16位字母、数字、下划线
    private static final String USERNAME_REGEX = "^[a-zA-Z0-9_]{4,16}$";
    // 邮箱正则表达式
    private static final String EMAIL_REGEX = "^[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+(\\.[a-zA-Z0-9_-]+)+$";
    // 密码正则表达式：8-20位，包含字母和数字
    private static final String PASSWORD_REGEX = "^(?=.*[a-zA-Z])(?=.*\\d)[a-zA-Z\\d]{8,20}$";
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void register(RegisterRequest request) {
        // 校验请求参数
        validateRegisterRequest(request);
        
        // 校验验证码
        if (!emailService.verifyCode(request.getEmail(), request.getVerificationCode())) {
            throw new IllegalArgumentException("验证码错误或已过期");
        }
        
        // 校验用户名是否已存在
        if (getUserByUsername(request.getUsername()) != null) {
            throw new IllegalArgumentException("用户名已存在");
        }
        
        // 校验邮箱是否已注册
        if (getUserByEmail(request.getEmail()) != null) {
            throw new IllegalArgumentException("邮箱已注册");
        }
        
        // 创建用户
        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        // 密码加密
        user.setPasswordHash(BCrypt.hashpw(request.getPassword()));
        // 设置默认昵称为用户名
        user.setNickname(request.getUsername());
        // 设置默认头像
        user.setAvatarUrl("/static/default-avatar.png");
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());
        
        userMapper.insert(user);
        
        log.info("用户注册成功: {}", user.getUsername());
    }
    
    @Override
    public LoginResponse login(LoginRequest request) {
        // 根据登录标识查找用户（可以是用户名或邮箱）
        User user = null;
        if (request.getLoginIdentifier().matches(EMAIL_REGEX)) {
            // 邮箱登录
            user = getUserByEmail(request.getLoginIdentifier());
        } else {
            // 用户名登录
            user = getUserByUsername(request.getLoginIdentifier());
        }
        
        // 用户不存在
        if (user == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        // 校验密码
        if (!BCrypt.checkpw(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("密码错误");
        }
        
        // 登录成功，生成token
        StpUtil.login(user.getId());
        String token = StpUtil.getTokenValue();
        
        // 更新最后登录时间
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        
        log.info("用户登录成功: {}", user.getUsername());
        
        // 创建登录响应 - 使用Builder模式创建
        LoginResponse.UserInfo userInfo = LoginResponse.UserInfo.builder()
                .id(user.getId())
                .username(user.getUsername())
                .nickname(user.getNickname())
                .avatarUrl(user.getAvatarUrl())
                .build();
                
        LoginResponse response = LoginResponse.builder()
                .token(token)
                .user(userInfo)
                .build();
        
        return response;
    }
    
    @Override
    public LoginResponse loginWithEmailCode(String email, String code) {
        // 验证邮箱验证码
        if (!emailService.verifyCode(email, code)) {
            throw new IllegalArgumentException("验证码无效或已过期");
        }
        
        // 查询用户是否存在
        User user = getUserByEmail(email);
        
        // 如果用户不存在，则自动注册
        if (user == null) {
            // 生成随机用户名和密码
            String username = generateUsername(email);
            String password = generateRandomString(12);
            
            // 创建新用户
            user = new User();
            user.setId(UUID.randomUUID().toString().replace("-", ""));
            user.setUsername(username);
            user.setEmail(email);
            user.setNickname(username);
            user.setPasswordHash(BCrypt.hashpw(password, BCrypt.gensalt()));
            user.setCreatedAt(LocalDateTime.now());
            user.setUpdatedAt(LocalDateTime.now());
            
            // 保存用户
            userMapper.insert(user);
        } else {
            // 更新最后更新时间
            user.setUpdatedAt(LocalDateTime.now());
            userMapper.updateById(user);
        }
        
        // 登录成功，生成token
        StpUtil.login(user.getId());
        String token = StpUtil.getTokenValue();
        
        log.info("用户通过邮箱验证码登录成功: {}", email);
        
        // 创建登录响应 - 使用Builder模式创建
        LoginResponse.UserInfo userInfo = LoginResponse.UserInfo.builder()
                .id(user.getId())
                .username(user.getUsername())
                .nickname(user.getNickname())
                .avatarUrl(user.getAvatarUrl())
                .build();
                
        LoginResponse response = LoginResponse.builder()
                .token(token)
                .user(userInfo)
                .build();
        
        return response;
    }
    
    @Override
    public boolean verifyEmailCode(String email, String code) {
        // 使用不删除验证码的方法进行验证
        return emailService.verifyCodeNoDelete(email, code);
    }
    
    @Override
    public void resetPasswordWithCode(String email, String code, String newPassword) {
        // 验证邮箱格式
        if (email == null || !email.matches(EMAIL_REGEX)) {
            throw new IllegalArgumentException("邮箱格式不正确");
        }
        
        // 验证新密码格式
        if (newPassword == null || !newPassword.matches("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[a-zA-Z\\d]{6,20}$")) {
            throw new IllegalArgumentException("密码必须包含大小写字母和数字，长度6-20位");
        }
        
        // 验证邮箱验证码（使用删除验证码的方法）
        if (!emailService.verifyCode(email, code)) {
            throw new IllegalArgumentException("验证码无效或已过期");
        }
        
        // 查询用户是否存在
        User user = getUserByEmail(email);
        if (user == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        // 更新用户密码
        user.setPasswordHash(BCrypt.hashpw(newPassword, BCrypt.gensalt()));
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        
        log.info("用户通过邮箱验证码重置密码成功: {}", email);
    }
    
    @Override
    public void updatePassword(String userId, String oldPassword, String newPassword) {
        // 查询用户是否存在
        User user = getUserById(userId);
        if (user == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        // 验证旧密码
        if (!BCrypt.checkpw(oldPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("原密码不正确");
        }
        
        // 更新用户密码
        user.setPasswordHash(BCrypt.hashpw(newPassword, BCrypt.gensalt()));
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        
        log.info("用户修改密码成功: {}", userId);
    }
    
    @Override
    public void updateUser(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException("用户ID不能为空");
        }
        
        User existingUser = getUserById(user.getId());
        if (existingUser == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
    }
    
    @Override
    public List<User> searchUsers(String keyword) {
        if (keyword == null || keyword.trim().isEmpty()) {
            return new ArrayList<>();
        }
        
        LambdaQueryWrapper<User> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.like(User::getUsername, keyword)
                .or()
                .like(User::getNickname, keyword)
                .or()
                .like(User::getEmail, keyword);
        
        return userMapper.selectList(queryWrapper);
    }
    
    @Override
    public User getUserById(String userId) {
        return userMapper.selectById(userId);
    }
    
    @Override
    public User getUserByUsername(String username) {
        LambdaQueryWrapper<User> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(User::getUsername, username);
        return userMapper.selectOne(queryWrapper);
    }
    
    @Override
    public User getUserByEmail(String email) {
        LambdaQueryWrapper<User> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(User::getEmail, email);
        return userMapper.selectOne(queryWrapper);
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public User updateUserInfo(User user) {
        // 获取数据库中的用户信息
        User dbUser = getUserById(user.getId());
        if (dbUser == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        // 只允许更新以下字段
        dbUser.setNickname(user.getNickname());
        dbUser.setBio(user.getBio());  // 个性签名
        dbUser.setGender(user.getGender());
        // 注意：User实体中没有birthday字段，已移除
        dbUser.setUpdatedAt(LocalDateTime.now());
        
        userMapper.updateById(dbUser);
        
        return dbUser;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String updateAvatar(String userId, MultipartFile file) {
        // 获取用户信息
        User user = getUserById(userId);
        if (user == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        // 注意：此方法现在由AvatarController调用OssService实现上传
        // 这里直接抛出异常，提示应当使用新方法
        throw new UnsupportedOperationException("此方法已被替换，请使用OssService上传头像");
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String updateAvatar(String userId, String avatarUrl) {
        // 获取用户信息
        User user = getUserById(userId);
        if (user == null) {
            throw new IllegalArgumentException("用户不存在");
        }
        
        // 更新头像URL
        user.setAvatarUrl(avatarUrl);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        
        log.info("用户{}更新头像: {}", userId, avatarUrl);
        return avatarUrl;
    }
    
    /**
     * 生成随机字符串
     * 
     * @param length 字符串长度
     * @return 随机字符串
     */
    private String generateRandomString(int length) {
        String characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
        StringBuilder builder = new StringBuilder();
        for (int i = 0; i < length; i++) {
            int index = (int) (Math.random() * characters.length());
            builder.append(characters.charAt(index));
        }
        return builder.toString();
    }
    
    /**
     * 生成随机用户名
     * 
     * @param email 邮箱
     * @return 随机用户名
     */
    private String generateUsername(String email) {
        String username = email.substring(0, email.indexOf("@"));
        return username + "_" + generateRandomString(4);
    }
    
    /**
     * 校验注册请求
     */
    private void validateRegisterRequest(RegisterRequest request) {
        if (request.getUsername() == null || !request.getUsername().matches(USERNAME_REGEX)) {
            throw new IllegalArgumentException("用户名必须为4-16位字母、数字或下划线");
        }
        
        if (request.getEmail() == null || !request.getEmail().matches(EMAIL_REGEX)) {
            throw new IllegalArgumentException("邮箱格式不正确");
        }
        
        if (request.getPassword() == null || !request.getPassword().matches(PASSWORD_REGEX)) {
            throw new IllegalArgumentException("密码必须为8-20位，且包含字母和数字");
        }
        
        if (request.getVerificationCode() == null || request.getVerificationCode().length() != 6) {
            throw new IllegalArgumentException("验证码必须为6位");
        }
    }
}