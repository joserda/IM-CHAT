package com.example.imbackend.config;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.util.ContentCachingRequestWrapper;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * 请求和响应日志过滤器，用于记录请求体和响应体内容
 */
@Slf4j
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class RequestResponseLoggingFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        // 包装请求和响应以便能够多次读取
        ContentCachingRequestWrapper requestWrapper = new ContentCachingRequestWrapper((HttpServletRequest) request);
        ContentCachingResponseWrapper responseWrapper = new ContentCachingResponseWrapper((HttpServletResponse) response);

        // 继续过滤器链
        chain.doFilter(requestWrapper, responseWrapper);

        // 获取请求URI
        String uri = requestWrapper.getRequestURI();
        
        // 记录请求体（POST、PUT等请求）
        byte[] requestBody = requestWrapper.getContentAsByteArray();
        if (requestBody.length > 0) {
            String requestContent = new String(requestBody, StandardCharsets.UTF_8);
            // 处理可能的敏感信息（如密码）
            requestContent = maskSensitiveInfo(requestContent);
            log.info("===> Request Body [{}]: {}", uri, requestContent);
        }

        // 记录响应体
        byte[] responseBody = responseWrapper.getContentAsByteArray();
        if (responseBody.length > 0) {
            String responseContent = new String(responseBody, StandardCharsets.UTF_8);
            log.info("<=== Response Body [{}]: {}", uri, responseContent);
        }

        // 复制响应内容到原始响应
        responseWrapper.copyBodyToResponse();
    }

    /**
     * 处理敏感信息，如密码
     */
    private String maskSensitiveInfo(String content) {
        // 简单处理，替换密码字段
        if (content.contains("\"password\":")) {
            return content.replaceAll("\"password\":\"[^\"]*\"", "\"password\":\"******\"");
        }
        return content;
    }
} 