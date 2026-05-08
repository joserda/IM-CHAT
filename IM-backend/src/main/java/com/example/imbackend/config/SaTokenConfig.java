package com.example.imbackend.config;

import cn.dev33.satoken.interceptor.SaInterceptor;
import cn.dev33.satoken.router.SaRouter;
import cn.dev33.satoken.stp.StpUtil;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Sa-Token 配置类
 * 主要配置Token的校验规则和鉴权路由
 */
@Slf4j
@Configuration
public class SaTokenConfig implements WebMvcConfigurer {

    /**
     * 添加Sa-Token拦截器
     */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // 注册Sa-Token拦截器，定义拦截路由
        registry.addInterceptor(new SaInterceptor(handle -> {
            // 指定路由拦截规则
            SaRouter.match("/**")
                    // 排除登录注册相关接口
                    .notMatch("/auth/login", "/auth/register", "/auth/request-email-code", 
                              "/auth/login-with-code", "/auth/forget-password", "/auth/verify-code",
                              "/auth/reset-password")
                    // 检查是否登录
                    .check(r -> StpUtil.checkLogin());
            
            // 不同角色权限配置 - 可以根据需要扩展
            // SaRouter.match("/admin/**", r -> StpUtil.checkRole("admin"));
        })).addPathPatterns("/**");
    }
} 