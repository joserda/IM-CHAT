package com.example.imbackend.service.impl;

import cn.hutool.core.util.StrUtil;
import cn.hutool.json.JSONUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.imbackend.pojo.entity.Moment;
import com.example.imbackend.pojo.entity.MomentComment;
import com.example.imbackend.pojo.entity.MomentLike;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.mapper.MomentCommentMapper;
import com.example.imbackend.mapper.MomentLikeMapper;
import com.example.imbackend.mapper.MomentMapper;
import com.example.imbackend.mapper.UserMapper;
import com.example.imbackend.service.FriendshipService;
import com.example.imbackend.service.MomentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 动态服务实现类
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MomentServiceImpl implements MomentService {

    private final MomentMapper momentMapper;
    private final MomentCommentMapper momentCommentMapper;
    private final MomentLikeMapper momentLikeMapper;
    private final UserMapper userMapper;
    private final FriendshipService friendshipService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Moment publishMoment(String userId, String content, List<String> imageUrls) {
        // 创建动态
        Moment moment = new Moment();
        moment.setUserId(userId);
        moment.setContent(content);
        moment.setVisibility("public"); // 默认为公开
        
        // 将图片URL列表转换为JSON字符串
        if (imageUrls != null && !imageUrls.isEmpty()) {
            moment.setImageUrls(JSONUtil.toJsonStr(imageUrls));
        }
        
        moment.setCreatedAt(LocalDateTime.now());
        
        // 保存动态
        momentMapper.insert(moment);
        
        return moment;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Moment publishMoment(String userId, String content, List<String> imageUrls, String visibility) {
        // 创建动态
        Moment moment = new Moment();
        moment.setUserId(userId);
        moment.setContent(content);
        
        // 设置可见范围
        if (visibility == null || visibility.isEmpty()) {
            moment.setVisibility("public"); // 默认为公开
        } else {
            // 验证可见范围参数
            if (!"public".equals(visibility) && !"friends".equals(visibility) && !"private".equals(visibility)) {
                visibility = "public"; // 参数不合法，默认为公开
            }
            moment.setVisibility(visibility);
        }
        
        // 将图片URL列表转换为JSON字符串
        if (imageUrls != null && !imageUrls.isEmpty()) {
            moment.setImageUrls(JSONUtil.toJsonStr(imageUrls));
        }
        
        moment.setCreatedAt(LocalDateTime.now());
        
        // 保存动态
        momentMapper.insert(moment);
        
        return moment;
    }

    @Override
    public List<Map<String, Object>> getMomentList(String userId, String lastMomentId, Integer limit, Boolean onlyMine, String visibilityType) {
        if (limit == null || limit <= 0) {
            limit = 10; // 默认每页10条
        }
        
        // 构建查询条件
        LambdaQueryWrapper<Moment> queryWrapper = new LambdaQueryWrapper<>();
        
        if (onlyMine != null && onlyMine) {
            // 只查询自己的动态，不考虑可见性
            queryWrapper.eq(Moment::getUserId, userId);
        } else {
            // 查询对当前用户可见的动态
            
            // 获取好友ID列表
            List<User> friends = friendshipService.getFriendList(userId);
            List<String> friendIds = friends.stream()
                    .map(User::getId)
                    .collect(Collectors.toList());
            
            if (visibilityType != null) {
                // 按特定可见性筛选
                if ("public".equals(visibilityType)) {
                    // 只查询公开的动态，过滤掉自己和好友的动态
                    queryWrapper.eq(Moment::getVisibility, "public");
                    
                    // 排除自己的动态
                    queryWrapper.ne(Moment::getUserId, userId);
                    
                    // 排除好友的动态
                    if (!friendIds.isEmpty()) {
                        queryWrapper.notIn(Moment::getUserId, friendIds);
                    }
                } else if ("friends".equals(visibilityType)) {
                    // 只查询好友的动态（好友可见 + 好友公开）
                    if (friendIds.isEmpty()) {
                        // 没有好友，只能看到自己的动态
                        queryWrapper.eq(Moment::getUserId, userId);
                    } else {
                        queryWrapper.and(wrapper -> 
                            // 好友发布的公开动态
                            wrapper.eq(Moment::getVisibility, "public")
                                  .in(Moment::getUserId, friendIds)
                            // 或者好友发布的好友可见动态
                            .or(w -> 
                                w.eq(Moment::getVisibility, "friends")
                                 .in(Moment::getUserId, friendIds)
                            )
                        );
                    }
                } else {
                    // 未知的可见性类型，使用默认查询逻辑
                    defaultVisibilityQuery(queryWrapper, userId, friendIds);
                }
            } else {
                // 未指定可见性类型，使用默认查询逻辑
                defaultVisibilityQuery(queryWrapper, userId, friendIds);
            }
        }
        
        // 分页条件
        if (lastMomentId != null ) {
            // 获取上一页最后一条动态的发布时间
            Moment lastMoment = momentMapper.selectById(lastMomentId);
            if (lastMoment != null) {
                queryWrapper.lt(Moment::getCreatedAt, lastMoment.getCreatedAt());
            }
        }
        
        // 按发布时间倒序排序
        queryWrapper.orderByDesc(Moment::getCreatedAt);
        
        // 限制返回条数
        queryWrapper.last("LIMIT " + limit);
        
        // 查询动态列表
        List<Moment> moments = momentMapper.selectList(queryWrapper);
        
        // 构建返回结果
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Moment moment : moments) {
            Map<String, Object> momentMap = new HashMap<>();
            momentMap.put("moment", moment);
            
            // 获取发布者信息
            User user = userMapper.selectById(moment.getUserId());
            momentMap.put("user", user);
            
            // 获取点赞数量
            LambdaQueryWrapper<MomentLike> likeQueryWrapper = new LambdaQueryWrapper<>();
            likeQueryWrapper.eq(MomentLike::getMomentId, moment.getId());
            Long likeCount = momentLikeMapper.selectCount(likeQueryWrapper);
            momentMap.put("likeCount", likeCount);
            
            // 检查当前用户是否已点赞
            LambdaQueryWrapper<MomentLike> userLikeQueryWrapper = new LambdaQueryWrapper<>();
            userLikeQueryWrapper.eq(MomentLike::getMomentId, moment.getId())
                    .eq(MomentLike::getUserId, userId);
            boolean isLiked = momentLikeMapper.selectCount(userLikeQueryWrapper) > 0;
            momentMap.put("isLiked", isLiked);
            
            // 获取评论数量
            LambdaQueryWrapper<MomentComment> commentQueryWrapper = new LambdaQueryWrapper<>();
            commentQueryWrapper.eq(MomentComment::getMomentId, moment.getId());
            Long commentCount = momentCommentMapper.selectCount(commentQueryWrapper);
            momentMap.put("commentCount", commentCount);
            
            // 解析图片URL列表
            if (StrUtil.isNotBlank(moment.getImageUrls())) {
                List<String> imageUrls = JSONUtil.toList(moment.getImageUrls(), String.class);
                momentMap.put("imageUrls", imageUrls);
            } else {
                momentMap.put("imageUrls", new ArrayList<>());
            }
            
            // 添加权限标志，前端可以根据此显示不同的操作选项
            boolean isOwner = userId.equals(String.valueOf(moment.getUserId()));
            momentMap.put("isOwner", isOwner);
            
            // 判断可见性级别
            String visibility = moment.getVisibility();
            momentMap.put("visibility", visibility);
            
            result.add(momentMap);
        }
        
        return result;
    }

    // 辅助方法：默认的可见性查询逻辑
    private void defaultVisibilityQuery(LambdaQueryWrapper<Moment> queryWrapper, String userId, List<String> friendIds) {
        // 构建查询条件:
        // 1. 自己的动态(所有可见级别)
        // 2. 公开的动态(所有人)
        // 3. 好友可见的动态(朋友发布的)
        queryWrapper.and(wrapper -> 
            // 自己的所有动态
            wrapper.eq(Moment::getUserId, userId)
            // 或者
            .or(w -> {
                // 公开的动态
                w.eq(Moment::getVisibility, "public");
                
                // 或者朋友可见的动态(限定为好友发布的)
                if (!friendIds.isEmpty()) {
                    w.or(fw -> 
                        fw.eq(Moment::getVisibility, "friends")
                          .in(Moment::getUserId, friendIds)
                    );
                }
            })
        );
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean toggleLikeMoment(String userId, String momentId) {
        // 检查动态是否存在
        Moment moment = momentMapper.selectById(momentId);
        if (moment == null) {
            throw new IllegalArgumentException("动态不存在");
        }
        
        // 检查是否已点赞
        LambdaQueryWrapper<MomentLike> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(MomentLike::getMomentId, momentId)
                .eq(MomentLike::getUserId, userId);
        
        MomentLike like = momentLikeMapper.selectOne(queryWrapper);
        
        if (like != null) {
            // 已点赞，取消点赞
            momentLikeMapper.deleteById(like.getId());
            return false;
        } else {
            // 未点赞，添加点赞
            MomentLike newLike = new MomentLike();
            newLike.setMomentId(momentId);
            newLike.setUserId(userId);
            newLike.setCreatedAt(LocalDateTime.now());
            
            momentLikeMapper.insert(newLike);
            return true;
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public MomentComment commentMoment(String userId, String momentId, String content) {
        // 检查动态是否存在
        Moment moment = momentMapper.selectById(momentId);
        if (moment == null) {
            throw new IllegalArgumentException("动态不存在");
        }
        
        // 创建评论
        MomentComment comment = new MomentComment();
        comment.setMomentId(momentId);
        comment.setUserId(userId);
        comment.setContent(content);
        comment.setCreatedAt(LocalDateTime.now());
        
        // 保存评论
        momentCommentMapper.insert(comment);
        
        return comment;
    }

    @Override
    public Map<String, Object> getMomentDetail(String momentId, String userId) {
        // 获取动态信息
        Moment moment = momentMapper.selectById(momentId);
        if (moment == null) {
            throw new IllegalArgumentException("动态不存在");
        }
        
        // 权限检查
        boolean isOwner = userId.equals(String.valueOf(moment.getUserId()));
        
        // 如果不是自己的动态，检查访问权限
        if (!isOwner) {
            // 检查可见性
            String visibility = moment.getVisibility();
            
            // 私有动态只有自己可见
            if ("private".equals(visibility)) {
                throw new IllegalArgumentException("无权查看该动态");
            }
            
            // 好友可见的动态，检查是否为好友关系
            if ("friends".equals(visibility)) {
                List<User> friends = friendshipService.getFriendList(userId);
                boolean isFriend = friends.stream()
                        .anyMatch(friend -> String.valueOf(moment.getUserId()).equals(friend.getId()));
                
                if (!isFriend) {
                    throw new IllegalArgumentException("无权查看该动态");
                }
            }
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("moment", moment);
        
        // 获取发布者信息
        User user = userMapper.selectById(moment.getUserId());
        if (user == null) {
            user = new User(); // 提供一个空User对象而不是null
            log.warn("动态 {} 的用户 {} 不存在", momentId, moment.getUserId());
        }
        result.put("user", user);
        
        // 获取点赞数量
        LambdaQueryWrapper<MomentLike> likeQueryWrapper = new LambdaQueryWrapper<>();
        likeQueryWrapper.eq(MomentLike::getMomentId, momentId);
        Long likeCount = momentLikeMapper.selectCount(likeQueryWrapper);
        result.put("likeCount", likeCount);
        
        // 检查当前用户是否已点赞
        LambdaQueryWrapper<MomentLike> userLikeQueryWrapper = new LambdaQueryWrapper<>();
        userLikeQueryWrapper.eq(MomentLike::getMomentId, momentId)
                .eq(MomentLike::getUserId, userId);
        boolean isLiked = momentLikeMapper.selectCount(userLikeQueryWrapper) > 0;
        result.put("isLiked", isLiked);
        
        // 获取评论数量
        LambdaQueryWrapper<MomentComment> commentQueryWrapper = new LambdaQueryWrapper<>();
        commentQueryWrapper.eq(MomentComment::getMomentId, momentId);
        Long commentCount = momentCommentMapper.selectCount(commentQueryWrapper);
        result.put("commentCount", commentCount);
        
        // 获取点赞列表
        List<User> likeUsers = getMomentLikes(momentId);
        result.put("likes", likeUsers);
        
        // 获取评论列表
        List<Map<String, Object>> comments = getMomentComments(momentId);
        result.put("comments", comments);
        
        // 解析图片URL列表
        if (StrUtil.isNotBlank(moment.getImageUrls())) {
            try {
                List<String> imageUrls = JSONUtil.toList(moment.getImageUrls(), String.class);
                result.put("imageUrls", imageUrls);
            } catch (Exception e) {
                log.error("解析动态图片URL失败: {}", e.getMessage(), e);
                result.put("imageUrls", new ArrayList<>());
            }
        } else {
            result.put("imageUrls", new ArrayList<>());
        }
        
        // 添加权限标志
        result.put("isOwner", isOwner);
        
        return result;
    }

    @Override
    public List<User> getMomentLikes(String momentId) {
        // 获取点赞用户ID列表
        LambdaQueryWrapper<MomentLike> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(MomentLike::getMomentId, momentId);
        
        List<MomentLike> likes = momentLikeMapper.selectList(queryWrapper);
        
        if (likes.isEmpty()) {
            return new ArrayList<>();
        }
        
        // 提取用户ID列表
        List<String> userIds = likes.stream()
                .map(MomentLike::getUserId)
                .collect(Collectors.toList());
        
        // 查询用户信息
        LambdaQueryWrapper<User> userQueryWrapper = new LambdaQueryWrapper<>();
        userQueryWrapper.in(User::getId, userIds);
        
        return userMapper.selectList(userQueryWrapper);
    }

    @Override
    public List<Map<String, Object>> getMomentComments(String momentId) {
        // 获取评论列表
        LambdaQueryWrapper<MomentComment> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(MomentComment::getMomentId, momentId);
        queryWrapper.orderByAsc(MomentComment::getCreatedAt);
        
        List<MomentComment> comments = momentCommentMapper.selectList(queryWrapper);
        
        // 构建返回结果
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (MomentComment comment : comments) {
            Map<String, Object> commentMap = new HashMap<>();
            commentMap.put("comment", comment);
            
            // 获取评论者信息
            User user = userMapper.selectById(comment.getUserId());
            commentMap.put("user", user);
            
            result.add(commentMap);
        }
        
        return result;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteMoment(String userId, String momentId) {
        // 检查动态是否存在
        Moment moment = momentMapper.selectById(momentId);
        if (moment == null) {
            throw new IllegalArgumentException("动态不存在");
        }
        
        // 检查是否为动态发布者
        if (!moment.getUserId().equals(userId)) {
            throw new IllegalArgumentException("只能删除自己发布的动态");
        }
        
        // 删除动态相关的点赞
        LambdaQueryWrapper<MomentLike> likeQueryWrapper = new LambdaQueryWrapper<>();
        likeQueryWrapper.eq(MomentLike::getMomentId, momentId);
        momentLikeMapper.delete(likeQueryWrapper);
        
        // 删除动态相关的评论
        LambdaQueryWrapper<MomentComment> commentQueryWrapper = new LambdaQueryWrapper<>();
        commentQueryWrapper.eq(MomentComment::getMomentId, momentId);
        momentCommentMapper.delete(commentQueryWrapper);
        
        // 删除动态
        momentMapper.deleteById(momentId);
        
        return true;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteComment(String userId, String commentId) {
        // 检查评论是否存在
        MomentComment comment = momentCommentMapper.selectById(commentId);
        if (comment == null) {
            throw new IllegalArgumentException("评论不存在");
        }
        
        // 检查是否为评论发布者或动态发布者
        if (!comment.getUserId().equals(userId)) {
            // 如果不是评论发布者，检查是否为动态发布者
            Moment moment = momentMapper.selectById(comment.getMomentId());
            if (moment == null || !moment.getUserId().equals(userId)) {
                throw new IllegalArgumentException("只能删除自己发布的评论或自己动态下的评论");
            }
        }
        
        // 删除评论
        momentCommentMapper.deleteById(commentId);
        
        return true;
    }
}
