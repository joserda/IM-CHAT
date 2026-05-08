package com.example.imbackend.common;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 通用响应对象
 * @param <T> 数据类型
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Result<T> {
    /**
     * 状态码
     */
    private int code;
    
    /**
     * 消息
     */
    private String msg;
    
    /**
     * 数据
     */
    private T data;
    
    /**
     * 枚举状态码
     */
    public enum ResultCode {
        SUCCESS(200, "操作成功"),
        ERROR(500, "操作失败"),
        UNAUTHORIZED(401, "未授权"),
        FORBIDDEN(403, "禁止访问"),
        NOT_FOUND(404, "资源不存在"),
        PARAM_ERROR(400, "参数错误");
        
        private final int code;
        private final String message;
        
        ResultCode(int code, String message) {
            this.code = code;
            this.message = message;
        }
        
        public int getCode() {
            return code;
        }
        
        public String getMessage() {
            return message;
        }
    }
    
    /**
     * 创建成功响应（默认消息）
     */
    public static <T> Result<T> success() {
        return new Result<>(ResultCode.SUCCESS.getCode(), ResultCode.SUCCESS.getMessage(), null);
    }
    
    /**
     * 创建成功响应（带数据）
     */
    public static <T> Result<T> success(T data) {
        return new Result<>(ResultCode.SUCCESS.getCode(), ResultCode.SUCCESS.getMessage(), data);
    }
    
    /**
     * 创建成功响应（带数据和消息）
     */
    public static <T> Result<T> success(T data, String msg) {
        return new Result<>(ResultCode.SUCCESS.getCode(), msg, data);
    }

    /**
     * 创建失败响应（带消息）
     */
    public static <T> Result<T> failed(String msg) {
        return new Result<>(ResultCode.ERROR.getCode(), msg, null);
    }
    
    /**
     * 创建错误响应（默认消息）
     */
    public static <T> Result<T> error() {
        return new Result<>(ResultCode.ERROR.getCode(), ResultCode.ERROR.getMessage(), null);
    }
    
    /**
     * 创建错误响应（带错误消息）
     */
    public static <T> Result<T> error(String msg) {
        return new Result<>(ResultCode.ERROR.getCode(), msg, null);
    }
    
    /**
     * 创建错误响应（带错误码和错误消息）
     */
    public static <T> Result<T> error(int code, String msg) {
        return new Result<>(code, msg, null);
    }
    
    /**
     * 创建未授权响应
     */
    public static <T> Result<T> unauthorized(String msg) {
        return new Result<>(ResultCode.UNAUTHORIZED.getCode(), msg, null);
    }
    
    /**
     * 创建禁止访问响应
     */
    public static <T> Result<T> forbidden(String msg) {
        return new Result<>(ResultCode.FORBIDDEN.getCode(), msg, null);
    }
    
    /**
     * 创建资源不存在响应
     */
    public static <T> Result<T> notFound(String msg) {
        return new Result<>(ResultCode.NOT_FOUND.getCode(), msg, null);
    }
    
    /**
     * 创建参数错误响应
     */
    public static <T> Result<T> paramError(String msg) {
        return new Result<>(ResultCode.PARAM_ERROR.getCode(), msg, null);
    }
}