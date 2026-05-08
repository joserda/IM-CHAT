package com.example.imbackend.service.impl;

import com.example.imbackend.service.FriendRequestMessageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.concurrent.TimeUnit;

@Service
public class FriendRequestMessageServiceImpl implements FriendRequestMessageService {

    private static final String REQUEST_MESSAGE_KEY_PREFIX = "friend_request:message:";
    // 好友请求消息在Redis中的过期时间，7天
    private static final long REQUEST_MESSAGE_EXPIRE_DAYS = 7;
    
    @Autowired
    private RedisTemplate<String, Object> redisTemplate;
    
    @Override
    public void saveRequestMessage(String requestId, String message) {
        if (requestId == null || message == null) {
            return;
        }
        
        String key = REQUEST_MESSAGE_KEY_PREFIX + requestId;
        // 存储消息内容，并设置过期时间
        redisTemplate.opsForValue().set(key, message, REQUEST_MESSAGE_EXPIRE_DAYS, TimeUnit.DAYS);
    }
    
    @Override
    public String getRequestMessage(String requestId) {
        if (requestId == null) {
            return null;
        }
        
        String key = REQUEST_MESSAGE_KEY_PREFIX + requestId;
        Object value = redisTemplate.opsForValue().get(key);
        return value != null ? value.toString() : null;
    }
    
    @Override
    public void deleteRequestMessage(String requestId) {
        if (requestId == null) {
            return;
        }
        
        String key = REQUEST_MESSAGE_KEY_PREFIX + requestId;
        redisTemplate.delete(key);
    }
} 