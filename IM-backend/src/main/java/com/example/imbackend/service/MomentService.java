package com.example.imbackend.service;

import com.example.imbackend.pojo.entity.Moment;
import com.example.imbackend.pojo.entity.MomentComment;
import com.example.imbackend.pojo.entity.User;

import java.util.List;
import java.util.Map;

/**
 * 动态服务接口
 */
public interface MomentService {
    
    /**
     * 发布动态
     * 
     * @param userId 用户ID
     * @param content 动态内容
     * @param imageUrls 图片URL列表
     * @return 发布的动态
     */
    Moment publishMoment(String userId, String content, List<String> imageUrls);
    
    /**
     * 发布动态（带可见性设置）
     * 
     * @param userId 用户ID
     * @param content 动态内容
     * @param imageUrls 图片URL列表
     * @param visibility 可见范围（public:公开, friends:好友可见, private:仅自己可见）
     * @return 发布的动态
     */
    Moment publishMoment(String userId, String content, List<String> imageUrls, String visibility);
    
    /**
     * 获取动态列表
     * 
     * @param userId 当前用户ID
     * @param lastMomentId 上一页最后一条动态ID（用于分页）
     * @param limit 每页条数
     * @param onlyMine 是否只获取自己的动态
     * @param visibilityType 指定可见性类型（public: 公开, friends: 好友可见）
     * @return 动态列表
     */
    List<Map<String, Object>> getMomentList(String userId, String lastMomentId, Integer limit, Boolean onlyMine, String visibilityType);
    
    /**
     * 点赞/取消点赞动态
     * 
     * @param userId 用户ID
     * @param momentId 动态ID
     * @return 是否点赞（true: 点赞, false: 取消点赞）
     */
    boolean toggleLikeMoment(String userId, String momentId);
    
    /**
     * 评论动态
     * 
     * @param userId 用户ID
     * @param momentId 动态ID
     * @param content 评论内容
     * @return 评论
     */
    MomentComment commentMoment(String userId, String momentId, String content);
    
    /**
     * 获取动态详情
     * 
     * @param momentId 动态ID
     * @param userId 当前用户ID
     * @return 动态详情（包含发布者信息、点赞列表、评论列表）
     */
    Map<String, Object> getMomentDetail(String momentId, String userId);
    
    /**
     * 获取动态点赞列表
     * 
     * @param momentId 动态ID
     * @return 点赞用户列表
     */
    List<User> getMomentLikes(String momentId);
    
    /**
     * 获取动态评论列表
     * 
     * @param momentId 动态ID
     * @return 评论列表（包含评论者信息）
     */
    List<Map<String, Object>> getMomentComments(String momentId);
    
    /**
     * 删除动态
     * 
     * @param userId 用户ID
     * @param momentId 动态ID
     * @return 是否删除成功
     */
    boolean deleteMoment(String userId, String momentId);
    
    /**
     * 删除评论
     * 
     * @param userId 用户ID
     * @param commentId 评论ID
     * @return 是否删除成功
     */
    boolean deleteComment(String userId, String commentId);
}
