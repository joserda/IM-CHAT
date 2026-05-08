package com.example.imbackend.pojo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

/**
 * 创建群组请求DTO
 */
@Data
public class GroupCreateDTO {
    /**
     * 群组名称
     */
    @NotBlank(message = "群组名称不能为空")
    private String name;
    
    /**
     * 群组描述
     */
    private String description;
    
    /**
     * 群组成员ID列表
     */
    @NotEmpty(message = "群组成员不能为空")
    private List<String> memberIds;
} 