package com.example.imbackend.netty;

import cn.hutool.json.JSONObject;
import cn.hutool.json.JSONUtil;
import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.service.GroupService;
import io.netty.bootstrap.ServerBootstrap;
import io.netty.channel.Channel;
import io.netty.channel.ChannelInitializer;
import io.netty.channel.ChannelPipeline;
import io.netty.channel.EventLoopGroup;
import io.netty.channel.nio.NioEventLoopGroup;
import io.netty.channel.socket.SocketChannel;
import io.netty.channel.socket.nio.NioServerSocketChannel;
import io.netty.handler.codec.http.HttpObjectAggregator;
import io.netty.handler.codec.http.HttpServerCodec;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import io.netty.handler.codec.http.websocketx.WebSocketServerProtocolHandler;
import io.netty.handler.stream.ChunkedWriteHandler;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import jakarta.annotation.Resource;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Netty WebSocket服务器
 */
@Slf4j
@Component
public class NettyWebSocketServer {

    @Value("${netty.websocket.port:8888}")
    private int port;

    @Value("${netty.websocket.path:/ws}")
    private String websocketPath;

    @Resource
    private NettyWebSocketHandler webSocketHandler;
    
    @Resource
    private GroupService groupService;
    
    // 静态引用，用于在静态方法中访问
    private static NettyWebSocketServer instance;

    private EventLoopGroup bossGroup;
    private EventLoopGroup workerGroup;
    private Channel serverChannel;

    /**
     * 用户ID和Channel的映射
     */
    private static final Map<String, Channel> USER_CHANNEL_MAP = new ConcurrentHashMap<>();

    /**
     * Channel和用户ID的映射
     */
    private static final Map<Channel, String> CHANNEL_USER_MAP = new ConcurrentHashMap<>();

    /**
     * 启动WebSocket服务器
     */
    @PostConstruct
    public void start() throws Exception {
        // 初始化静态实例
        instance = this;
        
        bossGroup = new NioEventLoopGroup(1);
        workerGroup = new NioEventLoopGroup();
        
        try {
            ServerBootstrap bootstrap = new ServerBootstrap();
            bootstrap.group(bossGroup, workerGroup)
                    .channel(NioServerSocketChannel.class)
                    .childHandler(new ChannelInitializer<SocketChannel>() {
                        @Override
                        protected void initChannel(SocketChannel ch) throws Exception {
                            ChannelPipeline pipeline = ch.pipeline();
                            // HTTP协议编解码器
                            pipeline.addLast(new HttpServerCodec());
                            // 支持大数据流
                            pipeline.addLast(new ChunkedWriteHandler());
                            // 聚合HTTP消息
                            pipeline.addLast(new HttpObjectAggregator(65536));
                            // WebSocket协议处理
                            pipeline.addLast(new WebSocketServerProtocolHandler(websocketPath, null, true));
                            // 自定义消息处理器
                            pipeline.addLast(webSocketHandler);
                        }
                    });
            
            serverChannel = bootstrap.bind(port).sync().channel();
            log.info("WebSocket服务器启动成功，端口：{}", port);
        } catch (Exception e) {
            log.error("WebSocket服务器启动失败", e);
            throw e;
        }
    }

    /**
     * 关闭WebSocket服务器
     */
    @PreDestroy
    public void stop() {
        if (serverChannel != null) {
            serverChannel.close();
        }
        if (bossGroup != null) {
            bossGroup.shutdownGracefully();
        }
        if (workerGroup != null) {
            workerGroup.shutdownGracefully();
        }
        log.info("WebSocket服务器已关闭");
    }

    /**
     * 添加用户Channel关联
     */
    public static void addUserChannel(String userId, Channel channel) {
        // 移除旧的关联
        Channel oldChannel = USER_CHANNEL_MAP.get(userId);
        if (oldChannel != null && oldChannel != channel) {
            CHANNEL_USER_MAP.remove(oldChannel);
        }
        
        // 添加新的关联
        USER_CHANNEL_MAP.put(userId, channel);
        CHANNEL_USER_MAP.put(channel, userId);
    }

    /**
     * 移除Channel关联
     */
    public static void removeChannel(Channel channel) {
        String userId = CHANNEL_USER_MAP.remove(channel);
        if (userId != null) {
            USER_CHANNEL_MAP.remove(userId);
        }
    }

    /**
     * 推送私聊消息
     */
    public static void sendPrivateMessage(Message message) {
        Channel receiverChannel = USER_CHANNEL_MAP.get(message.getReceiverId());
        if (receiverChannel != null && receiverChannel.isActive()) {
            JSONObject msgObj = new JSONObject();
            msgObj.set("type", "private_message");
            msgObj.set("data", message);
            
            receiverChannel.writeAndFlush(new TextWebSocketFrame(JSONUtil.toJsonStr(msgObj)));
            log.info("已推送私聊消息到用户：{}", message.getReceiverId());
        } else {
            log.info("用户{}不在线，消息将在用户上线后推送", message.getReceiverId());
        }
    }
    
    /**
     * 推送群聊消息
     */
    public static void sendGroupMessage(Message message) {
        String groupId = message.getGroupId();
        String senderId = message.getSenderId();
        
        // 构建消息对象
        JSONObject msgObj = new JSONObject();
        msgObj.set("type", "group_message");
        msgObj.set("data", message);
        
        // 获取群组所有成员ID
        List<User> groupMembers = instance.groupService.getGroupMembers(groupId);
        
        // 向所有在线的群成员推送消息（除发送者外）
        for (User member : groupMembers) {
            String userId = member.getId();
            
            // 跳过发送者自己
            if (userId.equals(senderId)) {
                continue;
            }
            
            Channel channel = USER_CHANNEL_MAP.get(userId);
            if (channel != null && channel.isActive()) {
                channel.writeAndFlush(new TextWebSocketFrame(JSONUtil.toJsonStr(msgObj)));
                log.debug("已推送群聊消息到群成员：{}", userId);
            }
        }
        
        log.info("已推送群聊消息到群组：{}", groupId);
    }

    /**
     * 获取在线用户数量
     */
    public static int getOnlineUserCount() {
        return USER_CHANNEL_MAP.size();
    }
}
