package com.example.imbackend.config;

import com.aliyun.oss.OSS;
import com.aliyun.oss.OSSClientBuilder;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * 阿里云OSS配置类
 */
@Data
@Configuration
@ConfigurationProperties(prefix = "aliyun.oss")
public class OssConfig {
    
    /**
     * OSS端点
     */
    private String endpoint;
    
    /**
     * 访问密钥ID
     */
    private String accessKeyId;
    
    /**
     * 访问密钥Secret
     */
    private String accessKeySecret;
    
    /**
     * 存储桶名称
     */
    private String bucketName;

    
    /**
     * 存储目录配置
     */
    private DirConfig dir;
    
    /**
     * 存储目录配置类
     */
    @Data
    public static class DirConfig {
        /**
         * 用户头像目录
         */
        private String avatar;
        
        /**
         * 群组头像目录
         */
        private String groupAvatar;
        
        /**
         * 附件目录
         */
        private String attachments;
        
        /**
         * 私聊文件目录
         */
        private String privateChatFiles;
        
        /**
         * 群聊文件目录
         */
        private String groupChatFiles;
    }
    
    /**
     * 创建OSS客户端Bean
     */
    @Bean
    public OSS ossClient() {
        return new OSSClientBuilder().build(endpoint, accessKeyId, accessKeySecret);
    }
} 