package com.example.imbackend.pojo.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

/**
 * 发布动态请求DTO
 */
@Data
public class MomentPublishDTO {
    /**
     * 动态内容
     */
    @NotBlank(message = "动态内容不能为空")
    private String content;
    
    /**
     * 图片URL列表
     */
    private List<String> imageUrls;
    
    /**
     * 可见范围（public:公开, friends:好友可见, private:仅自己可见）
     */
    private String visibility = "public";
} 