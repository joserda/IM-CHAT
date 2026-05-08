package com.example.imbackend.service.impl;

import com.aliyun.oss.OSS;
import com.aliyun.oss.model.ObjectMetadata;
import com.aliyun.oss.model.PutObjectRequest;
import com.example.imbackend.config.OssConfig;
import com.example.imbackend.service.OssService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.io.FilenameUtils;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/**
 * 阿里云OSS服务实现类
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OssServiceImpl implements OssService {
    
    private final OSS ossClient;
    private final OssConfig ossConfig;
    
    // 日期格式化
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyyMMdd");
    
    @Override
    public String uploadAvatar(String userId, MultipartFile file) {
        // 文件名：avatars/20240701/userId_uuid.jpg
        String objectName = getObjectName(ossConfig.getDir().getAvatar(), userId, file);
        return uploadFile(file, objectName);
    }
    
    @Override
    public String uploadGroupAvatar(String groupId, MultipartFile file) {
        // 文件名：group-avatars/20240701/groupId_uuid.jpg
        String objectName = getObjectName(ossConfig.getDir().getGroupAvatar(), groupId, file);
        return uploadFile(file, objectName);
    }
    
    @Override
    public String uploadAttachment(MultipartFile file) {
        // 文件名：attachments/20240701/uuid.jpg
        String objectName = getObjectName(ossConfig.getDir().getAttachments(), null, file);
        return uploadFile(file, objectName);
    }
    
    @Override
    public String uploadPrivateChatFile(String senderId, String receiverId, MultipartFile file) {
        log.info("上传私聊文件，发送者：{}，接收者：{}, 原始文件名：{}", 
                senderId, receiverId, file.getOriginalFilename());
                
        try {
            // 创建私聊文件ID格式：senderId_receiverId
            String chatId = senderId + "_" + receiverId;
            
            // 生成对象名称（存储路径）
            String objectName = getObjectName(ossConfig.getDir().getPrivateChatFiles(), chatId, file);
            
            log.info("私聊文件OSS路径: {}", objectName);
            
            // 上传文件
            uploadFile(file, objectName);
            
            // 返回文件URL
            return getFileUrl(objectName);
        } catch (Exception e) {
            log.error("上传私聊文件失败", e);
            throw new RuntimeException("上传私聊文件失败: " + e.getMessage(), e);
        }
    }
    
    @Override
    public String uploadGroupChatFile(String senderId, String groupId, MultipartFile file) {
        log.info("上传群聊文件，发送者：{}，群组：{}, 原始文件名：{}", 
                senderId, groupId, file.getOriginalFilename());
                
        try {
            // 创建群聊文件ID格式：senderId_groupId
            String chatId = senderId + "_" + groupId;
            
            // 生成对象名称（存储路径）
            String objectName = getObjectName(ossConfig.getDir().getGroupChatFiles(), chatId, file);
            
            log.info("群聊文件OSS路径: {}", objectName);
            
            // 上传文件
            uploadFile(file, objectName);
            
            // 返回文件URL
            return getFileUrl(objectName);
        } catch (Exception e) {
            log.error("上传群聊文件失败", e);
            throw new RuntimeException("上传群聊文件失败: " + e.getMessage(), e);
        }
    }
    
    @Override
    public void deleteFile(String objectName) {
        try {
            ossClient.deleteObject(ossConfig.getBucketName(), objectName);
            log.info("删除OSS文件成功: {}", objectName);
        } catch (Exception e) {
            log.error("删除OSS文件失败: {}", objectName, e);
        }
    }
    
    /**
     * 生成OSS对象名称
     *
     * @param baseDir 基础目录
     * @param id 资源ID（可以为空）
     * @param file 文件
     * @return OSS对象名称
     */
    private String getObjectName(String baseDir, String id, MultipartFile file) {
        // 获取当前日期，用于分层存储
        String datePath = LocalDateTime.now().format(FORMATTER);
        
        // 获取文件扩展名
        String extension = FilenameUtils.getExtension(file.getOriginalFilename());
        if (extension == null || extension.isEmpty()) {
            extension = "jpg"; // 默认扩展名
        }
        
        // 生成短UUID (前8位足够区分文件)
        String shortUuid = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        
        // 如果ID不为空，缩短ID (取ID的前6位)
        String filePrefix = "";
        if (id != null && !id.isEmpty()) {
            // 如果ID包含下划线，分别取两部分的前3位
            if (id.contains("_")) {
                String[] parts = id.split("_", 2);
                filePrefix = parts[0].substring(0, Math.min(parts[0].length(), 3)) + "_" 
                           + parts[1].substring(0, Math.min(parts[1].length(), 3)) + "_";
            } else {
                filePrefix = id.substring(0, Math.min(id.length(), 6)) + "_";
            }
        }
        
        // 保留原始文件名的一部分，确保不会太长
        String originalName = "";
        if (file.getOriginalFilename() != null) {
            String baseName = FilenameUtils.getBaseName(file.getOriginalFilename());
            if (baseName.length() > 0) {
                // 最多保留10个字符的原始文件名
                originalName = "_" + baseName.substring(0, Math.min(baseName.length(), 10));
            }
        }
        
        // 组装路径: 目录/日期/前缀_短UUID_原始文件名.扩展名
        return baseDir + datePath + "/" + filePrefix + shortUuid + originalName + "." + extension;
    }
    
    /**
     * 上传文件到OSS
     *
     * @param file 文件
     * @param objectName 对象名称
     * @return 文件URL
     */
    private String uploadFile(MultipartFile file, String objectName) {
        try {
            // 获取文件输入流
            InputStream inputStream = file.getInputStream();
            
            // 创建上传Object的Metadata
            ObjectMetadata metadata = new ObjectMetadata();
            metadata.setContentLength(file.getSize());
            metadata.setContentType(file.getContentType());
            
            // 创建上传请求
            PutObjectRequest putObjectRequest = new PutObjectRequest(ossConfig.getBucketName(), objectName, inputStream, metadata);
            
            log.info("准备上传文件到OSS: {}", objectName);
            
            // 上传文件
            ossClient.putObject(putObjectRequest);
            
            // 关闭输入流
            inputStream.close();
            
            log.info("上传文件成功: {}", objectName);
            
            // 返回文件URL
            return getFileUrl(objectName);
        } catch (IOException e) {
            log.error("上传文件失败: {}", e.getMessage(), e);
            throw new RuntimeException("上传文件失败: " + e.getMessage(), e);
        }
    }
    
    /**
     * 获取文件访问URL
     *
     * @param objectName OSS对象名称
     * @return 文件访问URL
     */
    private String getFileUrl(String objectName) {
        if (objectName == null || objectName.trim().isEmpty()) {
            log.error("生成文件URL失败: 对象名称为空");
            throw new RuntimeException("无法生成文件URL：对象名称为空");
        }
        
        try {
            // 构建完整URL
            String endpoint = ossConfig.getEndpoint();
            String bucketName = ossConfig.getBucketName();
            
            // 去除endpoint中的协议前缀
            String cleanEndpoint = endpoint.replace("https://", "").replace("http://", "");
            
            // 构建OSS标准URL: https://bucketname.endpoint/objectname
            String fileUrl = String.format("https://%s.%s/%s", bucketName, cleanEndpoint, objectName);
            
            log.info("生成文件访问URL: {} [对象名: {}]", fileUrl, objectName);
            
            return fileUrl;
        } catch (Exception e) {
            log.error("生成文件URL异常: {}", e.getMessage(), e);
            throw new RuntimeException("生成文件URL失败: " + e.getMessage());
        }
    }
    
    /**
     * 获取文件的ContentType
     *
     * @param fileName 文件名
     * @return ContentType
     */
    private String getContentType(String fileName) {
        String extension = FilenameUtils.getExtension(fileName);
        if (extension == null) {
            return "image/jpeg"; // 默认
        }
        
        switch (extension.toLowerCase()) {
            case "jpg":
            case "jpeg":
                return "image/jpeg";
            case "png":
                return "image/png";
            case "gif":
                return "image/gif";
            case "webp":
                return "image/webp";
            case "pdf":
                return "application/pdf";
            case "doc":
                return "application/msword";
            case "docx":
                return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
            case "xls":
                return "application/vnd.ms-excel";
            case "xlsx":
                return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            case "ppt":
                return "application/vnd.ms-powerpoint";
            case "pptx":
                return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
            case "mp3":
                return "audio/mpeg";
            case "mp4":
                return "video/mp4";
            default:
                return "application/octet-stream";
        }
    }
} 