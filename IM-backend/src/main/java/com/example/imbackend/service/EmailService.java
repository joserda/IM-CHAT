package com.example.imbackend.service;

public interface EmailService {

    /**
     * 发送验证码到指定邮箱
     *
     * @param toEmail 目标邮箱地址
     * @throws RuntimeException 当发送过于频繁或发送失败时
     */
    void sendVerificationCode(String toEmail);

    /**
     * 验证邮箱验证码是否正确，验证后删除验证码
     *
     * @param email 邮箱地址
     * @param code  验证码
     * @return 验证码是否正确
     */
    boolean verifyCode(String email, String code);
    
    /**
     * 验证邮箱验证码是否正确，但不删除验证码
     * 用于需要分步验证的场景，如忘记密码流程
     *
     * @param email 邮箱地址
     * @param code  验证码
     * @return 验证码是否正确
     */
    boolean verifyCodeNoDelete(String email, String code);
}