package com.example.imbackend.controller;

import com.example.imbackend.common.Result;
import com.example.imbackend.config.OssConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * OSS配置测试控制器
 */
@Slf4j
@RestController
@RequestMapping("/oss-test")
@RequiredArgsConstructor
public class OssTestController {
    
    private final OssConfig ossConfig;
    
    /**
     * 测试OSS配置
     */
    @GetMapping("/config")
    public Result<OssConfig> getOssConfig() {
        // 注意：实际生产环境中不应该暴露这些敏感信息
        // 这里仅用于开发测试阶段
        return Result.success(ossConfig);
    }
} 