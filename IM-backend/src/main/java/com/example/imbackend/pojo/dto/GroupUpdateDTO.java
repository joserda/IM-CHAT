package com.example.imbackend.pojo.dto;

import lombok.Data;

/**
 * 更新群组信息请求DTO
 */
@Data
public class GroupUpdateDTO {
    /**
     * 群组名称
     */
    private String name;
    
    /**
     * 群组描述
     */
    private String description;
    
    /**
     * 群组头像URL
     */
    private String avatarUrl;
} 