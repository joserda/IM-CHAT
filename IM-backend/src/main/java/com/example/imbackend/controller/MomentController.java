package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.Result;
import com.example.imbackend.pojo.dto.MomentPublishDTO;
import com.example.imbackend.pojo.entity.Moment;
import com.example.imbackend.pojo.entity.MomentComment;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.service.MomentService;
import com.example.imbackend.service.OssService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 动态控制器
 */
@Slf4j
@RestController
@RequestMapping("/moments")
@RequiredArgsConstructor
public class MomentController {

    private final MomentService momentService;
    private final OssService ossService;

    /**
     * 发布动态
     */
    @PostMapping
    public Result<Moment> publishMoment(@RequestBody MomentPublishDTO dto) {
        String currentUserId = StpUtil.getLoginIdAsString();
        Moment moment = momentService.publishMoment(currentUserId, dto.getContent(), dto.getImageUrls(), dto.getVisibility());
        return Result.success(moment);
    }

    /**
     * 上传动态图片
     */
    @PostMapping("/upload/images")
    public Result<List<String>> uploadMomentImages(@RequestParam("files") MultipartFile[] files) {
        String currentUserId = StpUtil.getLoginIdAsString();
        log.info("用户{}上传动态图片，数量：{}", currentUserId, files.length);
        
        try {
            // 验证文件数量
            if (files.length > 9) {
                return Result.failed("最多只能上传9张图片");
            }
            
            // 验证文件类型和大小
            for (MultipartFile file : files) {
                // 获取文件类型
                String contentType = file.getContentType();
                if (contentType == null || !contentType.startsWith("image/")) {
                    return Result.failed("只能上传图片文件");
                }
                
                // 文件大小限制：5MB
                long maxSize = 5 * 1024 * 1024; // 5MB
                if (file.getSize() > maxSize) {
                    return Result.failed("图片大小不能超过5MB");
                }
            }
            
            // 上传所有图片
            List<String> imageUrls = Arrays.stream(files)
                .map(ossService::uploadAttachment)
                .collect(Collectors.toList());
            
            log.info("用户{}上传动态图片成功，URLs：{}", currentUserId, imageUrls);
            return Result.success(imageUrls);
        } catch (Exception e) {
            log.error("上传动态图片失败", e);
            return Result.failed("上传图片失败: " + e.getMessage());
        }
    }

    /**
     * 获取动态列表
     */
    @GetMapping
    public Result<List<Map<String, Object>>> getMomentList(
            @RequestParam(required = false) String lastMomentId,
            @RequestParam(required = false, defaultValue = "10") Integer limit,
            @RequestParam(required = false, defaultValue = "false") Boolean onlyMine,
            @RequestParam(required = false) String visibilityType) {
        
        String currentUserId = StpUtil.getLoginIdAsString();
        List<Map<String, Object>> moments = momentService.getMomentList(currentUserId, lastMomentId, limit, onlyMine, visibilityType);
        return Result.success(moments);
    }

    /**
     * 点赞/取消点赞动态
     */
    @PostMapping("/{momentId}/like")
    public Result<Boolean> toggleLikeMoment(@PathVariable String momentId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean isLiked = momentService.toggleLikeMoment(currentUserId, momentId);
        return Result.success(isLiked);
    }

    /**
     * 评论动态
     */
    @PostMapping("/{momentId}/comment")
    public Result<MomentComment> commentMoment(@PathVariable String momentId, @RequestBody Map<String, String> params) {
        String currentUserId = StpUtil.getLoginIdAsString();
        // content: 评论内容，类型为String
        String content = params.get("content");
        
        MomentComment comment = momentService.commentMoment(currentUserId, momentId, content);
        return Result.success(comment);
    }

    /**
     * 获取动态详情
     */
    @GetMapping("/{momentId}")
    public Result<Map<String, Object>> getMomentDetail(@PathVariable String momentId) {
        log.info("请求获取动态详情，动态ID: {}", momentId);
        String currentUserId = StpUtil.getLoginIdAsString();
        log.info("当前用户ID: {}", currentUserId);
        
        try {
            Map<String, Object> detail = momentService.getMomentDetail(momentId, currentUserId);
            log.info("成功获取动态详情, 动态ID: {}", momentId);
            return Result.success(detail);
        } catch (IllegalArgumentException e) {
            log.warn("获取动态详情失败: {}", e.getMessage());
            return Result.failed(e.getMessage());
        } catch (Exception e) {
            log.error("获取动态详情时发生错误", e);
            return Result.failed("获取动态详情失败：" + e.getMessage());
        }
    }

    /**
     * 获取动态点赞列表
     */
    @GetMapping("/{momentId}/likes")
    public Result<List<User>> getMomentLikes(@PathVariable String momentId) {
        List<User> likes = momentService.getMomentLikes(momentId);
        return Result.success(likes);
    }

    /**
     * 获取动态评论列表
     */
    @GetMapping("/{momentId}/comments")
    public Result<List<Map<String, Object>>> getMomentComments(@PathVariable String momentId) {
        List<Map<String, Object>> comments = momentService.getMomentComments(momentId);
        return Result.success(comments);
    }

    /**
     * 删除动态
     */
    @DeleteMapping("/{momentId}")
    public Result<Boolean> deleteMoment(@PathVariable String momentId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean success = momentService.deleteMoment(currentUserId, momentId);
        return Result.success(success);
    }

    /**
     * 删除评论
     */
    @DeleteMapping("/comments/{commentId}")
    public Result<Boolean> deleteComment(@PathVariable String commentId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean success = momentService.deleteComment(currentUserId, commentId);
        return Result.success(success);
    }
}
