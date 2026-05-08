package com.example.imbackend.service;

import org.springframework.web.multipart.MultipartFile;

/**
 * 阿里云OSS服务接口
 */
public interface OssService {
    
    /**
     * 上传用户头像
     *
     * @param userId 用户ID
     * @param file 头像文件
     * @return 头像URL
     */
    String uploadAvatar(String userId, MultipartFile file);
    
    /**
     * 上传群组头像
     *
     * @param groupId 群组ID
     * @param file 头像文件
     * @return 头像URL
     */
    String uploadGroupAvatar(String groupId, MultipartFile file);
    
    /**
     * 上传附件
     *
     * @param file 附件文件
     * @return 附件URL
     */
    String uploadAttachment(MultipartFile file);
    
    /**
     * 上传私聊文件
     *
     * @param senderId 发送者ID
     * @param receiverId 接收者ID
     * @param file 文件
     * @return 文件URL
     */
    String uploadPrivateChatFile(String senderId, String receiverId, MultipartFile file);
    
    /**
     * 上传群聊文件
     *
     * @param senderId 发送者ID
     * @param groupId 群组ID
     * @param file 文件
     * @return 文件URL
     */
    String uploadGroupChatFile(String senderId, String groupId, MultipartFile file);
    
    /**
     * 删除OSS文件
     *
     * @param objectName OSS对象名称
     */
    void deleteFile(String objectName);
} 