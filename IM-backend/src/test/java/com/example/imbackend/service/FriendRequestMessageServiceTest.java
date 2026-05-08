package com.example.imbackend.service;

import com.example.imbackend.service.impl.FriendRequestMessageServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class FriendRequestMessageServiceTest {

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private ValueOperations<String, Object> valueOperations;

    @InjectMocks
    private FriendRequestMessageServiceImpl friendRequestMessageService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    void testSaveRequestMessage() {
        // Arrange
        Long requestId = 123456789L;
        String message = "请求添加好友，我是张三";

        // Act
        friendRequestMessageService.saveRequestMessage(requestId, message);

        // Assert
        verify(valueOperations).set(
                eq("friend_request:message:" + requestId),
                eq(message),
                eq(7L),
                eq(TimeUnit.DAYS)
        );
    }

    @Test
    void testGetRequestMessage() {
        // Arrange
        Long requestId = 123456789L;
        String expectedMessage = "请求添加好友，我是张三";
        when(valueOperations.get(anyString())).thenReturn(expectedMessage);

        // Act
        String actualMessage = friendRequestMessageService.getRequestMessage(requestId);

        // Assert
        assertEquals(expectedMessage, actualMessage);
        verify(valueOperations).get("friend_request:message:" + requestId);
    }

    @Test
    void testDeleteRequestMessage() {
        // Arrange
        Long requestId = 123456789L;

        // Act
        friendRequestMessageService.deleteRequestMessage(requestId);

        // Assert
        verify(redisTemplate).delete("friend_request:message:" + requestId);
    }
} 