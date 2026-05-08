package com.example.imbackend.config.web;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.ModelAndView;

import java.util.Enumeration;

/**
 * 日志拦截器，用于记录API请求和响应日志
 */
@Slf4j
@Component
public class LoggingInterceptor implements HandlerInterceptor {

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        // 记录请求开始时间
        request.setAttribute("startTime", System.currentTimeMillis());
        
        // 获取请求方法和URI
        String method = request.getMethod();
        String uri = request.getRequestURI();
        
        // 记录请求头
        StringBuilder headers = new StringBuilder();
        Enumeration<String> headerNames = request.getHeaderNames();
        while (headerNames.hasMoreElements()) {
            String headerName = headerNames.nextElement();
            // 不记录敏感信息，如Authorization等
            if (!"Authorization".equalsIgnoreCase(headerName)) {
                headers.append(headerName).append(": ").append(request.getHeader(headerName)).append(", ");
            } else {
                headers.append(headerName).append(": ********, ");
            }
        }
        
        // 记录请求参数（针对GET请求）
        StringBuilder params = new StringBuilder();
        Enumeration<String> paramNames = request.getParameterNames();
        while (paramNames.hasMoreElements()) {
            String paramName = paramNames.nextElement();
            params.append(paramName).append("=").append(request.getParameter(paramName)).append(", ");
        }
        
        // 打印请求信息
        log.info("===> Request: {} -> {}, Params: [{}]\n", method, uri, params);
//        log.info("===> Request: {} {}, Headers: [{}], Params: [{}]", method, uri, headers, params);
        
        return true;
    }

    @Override
    public void postHandle(HttpServletRequest request, HttpServletResponse response, Object handler, ModelAndView modelAndView) throws Exception {
        // 暂不处理
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) throws Exception {
        // 计算请求处理时间
        long startTime = (Long) request.getAttribute("startTime");
        long duration = System.currentTimeMillis() - startTime;
        
        // 记录响应信息
        String uri = request.getRequestURI();
        int status = response.getStatus();
        
        // 打印响应信息
        log.info("<=== Response  ->  请求方法:{}; 路径:{}; 状态码:status {}.\n", request.getMethod(), uri, status);
//        log.info("<=== Response: {} {} completed in {}ms with status {}", request.getMethod(), uri, duration, status);
        
        // 如果有异常，记录异常信息
        if (ex != null) {
            log.error("Exception during request processing: {}", ex.getMessage(), ex);
        }
    }
} 