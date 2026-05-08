package com.example.imbackend.netty;

import cn.dev33.satoken.stp.StpUtil;
import cn.hutool.json.JSONObject;
import cn.hutool.json.JSONUtil;
import io.netty.channel.ChannelHandler;
import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.SimpleChannelInboundHandler;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * WebSocket消息处理器
 */
@Slf4j
@Component
@ChannelHandler.Sharable
public class NettyWebSocketHandler extends SimpleChannelInboundHandler<TextWebSocketFrame> {

    @Override
    protected void channelRead0(ChannelHandlerContext ctx, TextWebSocketFrame msg) throws Exception {
        String text = msg.text();
        log.info("收到消息：{}", text);
        
        try {
            // 解析消息
            JSONObject jsonObject = JSONUtil.parseObj(text);
            String type = jsonObject.getStr("type");
            
            // 根据消息类型处理
            switch (type) {
                case "auth":
                    handleAuth(ctx, jsonObject);
                    break;
                case "heartbeat":
                    handleHeartbeat(ctx);
                    break;
                default:
                    log.warn("未知的消息类型：{}", type);
            }
        } catch (Exception e) {
            log.error("处理消息异常", e);
        }
    }

    /**
     * 处理认证消息
     */
    private void handleAuth(ChannelHandlerContext ctx, JSONObject jsonObject) {
        String token = jsonObject.getStr("token");
        if (token == null || token.isEmpty()) {
            sendErrorMessage(ctx, "token不能为空");
            return;
        }
        
        // 验证token
        Object loginId = StpUtil.getLoginIdByToken(token);
        if (loginId == null) {
            sendErrorMessage(ctx, "认证失败，请重新登录");
            ctx.channel().close();
            return;
        }

        String userId = String.valueOf(loginId.toString());
        
        // 将用户ID与Channel关联
        NettyWebSocketServer.addUserChannel(userId, ctx.channel());
        
        // 发送认证成功消息
        JSONObject response = new JSONObject();
        response.set("type", "auth");
        response.set("status", "success");
        response.set("userId", userId);
        ctx.channel().writeAndFlush(new TextWebSocketFrame(response.toString()));
        
        log.info("用户{}认证成功", userId);
    }

    /**
     * 处理心跳消息
     */
    private void handleHeartbeat(ChannelHandlerContext ctx) {
        JSONObject response = new JSONObject();
        response.set("type", "heartbeat");
        response.set("time", System.currentTimeMillis());
        ctx.channel().writeAndFlush(new TextWebSocketFrame(response.toString()));
    }

    /**
     * 发送错误消息
     */
    private void sendErrorMessage(ChannelHandlerContext ctx, String message) {
        JSONObject response = new JSONObject();
        response.set("type", "error");
        response.set("message", message);
        ctx.channel().writeAndFlush(new TextWebSocketFrame(response.toString()));
    }

    @Override
    public void channelActive(ChannelHandlerContext ctx) throws Exception {
        log.info("客户端连接：{}", ctx.channel().remoteAddress());
        super.channelActive(ctx);
    }

    @Override
    public void channelInactive(ChannelHandlerContext ctx) throws Exception {
        log.info("客户端断开连接：{}", ctx.channel().remoteAddress());
        // 移除用户Channel关联
        NettyWebSocketServer.removeChannel(ctx.channel());
        super.channelInactive(ctx);
    }

    @Override
    public void exceptionCaught(ChannelHandlerContext ctx, Throwable cause) throws Exception {
        log.error("WebSocket异常", cause);
        ctx.close();
    }
}
