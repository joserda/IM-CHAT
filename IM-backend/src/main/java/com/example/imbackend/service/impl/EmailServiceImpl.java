package com.example.imbackend.service.impl;

import com.example.imbackend.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.util.Random;
import java.util.concurrent.TimeUnit;

@Service
public class EmailServiceImpl implements EmailService {

    @Autowired
    private JavaMailSender mailSender;

    @Autowired
    private StringRedisTemplate redisTemplate;

    @Value("${spring.mail.username}")
    private String fromEmail;
    
    private static final Logger log = LoggerFactory.getLogger(EmailServiceImpl.class);

    private static final String VERIFY_CODE_PREFIX = "verify_code:email:";
    private static final long CODE_EXPIRE_MINUTES = 5;
    private static final long RESEND_INTERVAL_SECONDS = 60;

    @Override
    public void sendVerificationCode(String toEmail) {
        // 检查发送频率限制
        String rateLimitKey = "rate_limit:" + toEmail;
        Boolean canSend = redisTemplate.opsForValue().setIfAbsent(rateLimitKey, "1", RESEND_INTERVAL_SECONDS, TimeUnit.SECONDS);
        if (Boolean.FALSE.equals(canSend)) {
            throw new RuntimeException("请求过于频繁，请稍后再试");
        }

        // 生成6位随机验证码
        String verificationCode = generateVerificationCode();

        // 发送邮件
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(toEmail);
        message.setSubject("IM Platform - 验证码");
        message.setText("您的验证码是: " + verificationCode + "\n该验证码将在" + CODE_EXPIRE_MINUTES + "分钟后过期。");

        mailSender.send(message);

        // 将验证码保存到Redis，设置过期时间
        String codeKey = VERIFY_CODE_PREFIX + toEmail;
        redisTemplate.opsForValue().set(codeKey, verificationCode, CODE_EXPIRE_MINUTES, TimeUnit.MINUTES);
        
        log.info("已发送验证码到邮箱: {}", toEmail);
    }

    @Override
    public boolean verifyCode(String email, String code) {
        String codeKey = VERIFY_CODE_PREFIX + email;
        String savedCode = redisTemplate.opsForValue().get(codeKey);

        if (savedCode != null && savedCode.equals(code)) {
            // 验证成功后删除验证码
            redisTemplate.delete(codeKey);
            log.info("验证码验证成功并已删除: {}", email);
            return true;
        }
        log.info("验证码验证失败: {}", email);
        return false;
    }
    
    @Override
    public boolean verifyCodeNoDelete(String email, String code) {
        String codeKey = VERIFY_CODE_PREFIX + email;
        String savedCode = redisTemplate.opsForValue().get(codeKey);

        boolean isValid = savedCode != null && savedCode.equals(code);
        log.info("验证码验证(不删除): {}, 结果: {}", email, isValid);
        return isValid;
    }

    private String generateVerificationCode() {
        Random random = new Random();
        StringBuilder code = new StringBuilder();
        for (int i = 0; i < 6; i++) {
            code.append(random.nextInt(10));
        }
        return code.toString();
    }
}