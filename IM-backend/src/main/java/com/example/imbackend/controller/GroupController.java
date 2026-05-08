package com.example.imbackend.controller;

import cn.dev33.satoken.stp.StpUtil;
import com.example.imbackend.common.Result;
import com.example.imbackend.pojo.dto.GroupCreateDTO;
import com.example.imbackend.pojo.dto.GroupMemberDTO;
import com.example.imbackend.pojo.dto.GroupUpdateDTO;
import com.example.imbackend.pojo.entity.Group;
import com.example.imbackend.pojo.entity.GroupMember;
import com.example.imbackend.pojo.entity.Message;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.service.GroupService;
import com.example.imbackend.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * 群组控制器
 */
@RestController
@RequestMapping("/groups")
@RequiredArgsConstructor
public class GroupController {

    private final GroupService groupService;
    private final MessageService messageService;
    private final AvatarController avatarController;

    /**
     * 创建群组
     */
    @PostMapping
    public Result<Group> createGroup(@RequestBody GroupCreateDTO dto) {
        String currentUserId = StpUtil.getLoginIdAsString();
        Group group = groupService.createGroup(currentUserId, dto.getName(), dto.getDescription(), dto.getMemberIds());
        return Result.success(group);
    }

    /**
     * 获取用户加入的群组列表
     */
    @GetMapping
    public Result<List<Group>> getUserGroups() {
        String currentUserId = StpUtil.getLoginIdAsString();
        List<Group> groups = groupService.getUserGroups(currentUserId);
        return Result.success(groups);
    }

    /**
     * 获取群组信息
     */
    @GetMapping("/{groupId}")
    public Result<Group> getGroupById(@PathVariable String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        
        // 检查用户是否为群组成员
        if (!groupService.isGroupMember(currentUserId, groupId)) {
            return Result.failed("您不是该群组成员");
        }
        
        Group group = groupService.getGroupById(groupId);
        return Result.success(group);
    }

    /**
     * 获取群组成员列表
     */
    @GetMapping("/{groupId}/members")
    public Result<List<User>> getGroupMembers(@PathVariable String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        
        // 检查用户是否为群组成员
        if (!groupService.isGroupMember(currentUserId, groupId)) {
            return Result.failed("您不是该群组成员");
        }
        
        List<User> members = groupService.getGroupMembers(groupId);
        return Result.success(members);
    }

    /**
     * 获取带角色信息的群组成员列表
     */
    @GetMapping("/{groupId}/members/roles")
    public Result<List<GroupMemberDTO>> getGroupMembersWithRoles(@PathVariable String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        
        // 检查用户是否为群组成员
        if (!groupService.isGroupMember(currentUserId, groupId)) {
            return Result.failed("您不是该群组成员");
        }
        
        List<GroupMemberDTO> members = groupService.getGroupMembersWithRoles(groupId);
        return Result.success(members);
    }

    /**
     * 退出群组
     */
    @PostMapping("/{groupId}/quit")
    public Result<Boolean> quitGroup(@PathVariable String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean success = groupService.quitGroup(currentUserId, groupId);
        return Result.success(success);
    }

    /**
     * 发送群消息
     */
    @PostMapping("/{groupId}/messages")
    public Result<Message> sendGroupMessage(@PathVariable String groupId, @RequestBody Map<String, Object> params) {
        String currentUserId = StpUtil.getLoginIdAsString();
        
        // 检查用户是否为群组成员
        if (!groupService.isGroupMember(currentUserId, groupId)) {
            return Result.failed("您不是该群组成员，无法发送消息");
        }
        
        // 从参数中获取消息内容
        // content: 消息内容，类型为String
        String content = (String) params.get("content");
        // contentType: 消息类型，类型为String，可能的值: text, image, voice, video, file等
        String contentType = (String) params.get("contentType");
        
        Message message = messageService.sendGroupMessage(currentUserId, groupId, content, contentType);
        return Result.success(message);
    }

    /**
     * 获取群聊消息记录
     */
    @GetMapping("/{groupId}/messages")
    public Result<List<Message>> getGroupMessageHistory(
            @PathVariable String groupId,
            @RequestParam(required = false) String lastMessageId,
            @RequestParam(required = false, defaultValue = "20") Integer limit) {
        
        String currentUserId = StpUtil.getLoginIdAsString();
        
        // 检查用户是否为群组成员
        if (!groupService.isGroupMember(currentUserId, groupId)) {
            return Result.failed("您不是该群组成员，无法查看消息");
        }
        
        List<Message> messages = messageService.getGroupMessageHistory(currentUserId, groupId, lastMessageId, limit);
        return Result.success(messages);
    }
    
    /**
     * 更新群组信息
     */
    @PutMapping("/{groupId}")
    public Result<Group> updateGroupInfo(@PathVariable String groupId, @RequestBody GroupUpdateDTO dto) {
        String currentUserId = StpUtil.getLoginIdAsString();
        Group group = groupService.updateGroupInfo(currentUserId, groupId, dto.getName(), dto.getDescription(), dto.getAvatarUrl());
        return Result.success(group);
    }
    
    /**
     * 添加群成员
     */
    @PostMapping("/{groupId}/members")
    public Result<List<GroupMember>> addGroupMembers(@PathVariable String groupId, @RequestBody Map<String, Object> params) {
        String currentUserId = StpUtil.getLoginIdAsString();
        // memberIds: 要添加的成员ID列表，类型为List<String>
        @SuppressWarnings("unchecked")
        List<String> memberIds = (List<String>) params.get("memberIds");
        
        List<GroupMember> members = groupService.addGroupMembers(currentUserId, groupId, memberIds);
        return Result.success(members);
    }
    
    /**
     * 移除群成员
     */
    @DeleteMapping("/{groupId}/members/{memberId}")
    public Result<Boolean> removeGroupMember(@PathVariable String groupId, @PathVariable String memberId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean success = groupService.removeGroupMember(currentUserId, groupId, memberId);
        return Result.success(success);
    }
    
    /**
     * 设置/取消管理员
     */
    @PutMapping("/{groupId}/members/{memberId}/role")
    public Result<GroupMember> updateMemberRole(
            @PathVariable String groupId,
            @PathVariable String memberId,
            @RequestBody Map<String, Object> params) {
        
        String currentUserId = StpUtil.getLoginIdAsString();
        // isAdmin: 是否设为管理员，类型为Boolean，true表示设为管理员，false表示取消管理员
        boolean isAdmin = Boolean.TRUE.equals(params.get("isAdmin"));
        
        GroupMember member = groupService.updateMemberRole(currentUserId, groupId, memberId, isAdmin);
        return Result.success(member);
    }
    
    /**
     * 转让群主
     */
    @PostMapping("/{groupId}/transfer-ownership/{newOwnerId}")
    public Result<Boolean> transferOwnership(
            @PathVariable String groupId,
            @PathVariable String newOwnerId) {
        
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean success = groupService.transferOwnership(currentUserId, groupId, newOwnerId);
        return Result.success(success);
    }
    
    /**
     * 解散群组
     */
    @DeleteMapping("/{groupId}")
    public Result<Boolean> dissolveGroup(@PathVariable String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        boolean success = groupService.dissolveGroup(currentUserId, groupId);
        return Result.success(success);
    }
    
    /**
     * 根据ID搜索可加入的群组
     */
    @GetMapping("/search/{groupId}")
    public Result<Group> searchGroupById(@PathVariable String groupId) {
        String currentUserId = StpUtil.getLoginIdAsString();
        Group group = groupService.searchGroupById(groupId, currentUserId);
        
        if (group == null) {
            return Result.failed("未找到可加入的群组，群组可能不存在或您已是成员");
        }
        
        return Result.success(group);
    }
    
    /**
     * 搜索可加入的公开群组
     */
    @GetMapping("/search")
    public Result<List<Group>> searchPublicGroups(
            @RequestParam(required = true) String keyword,
            @RequestParam(required = false, defaultValue = "10") Integer limit) {
        
        // 参数验证
        if (keyword == null || keyword.trim().isEmpty()) {
            return Result.failed("搜索关键词不能为空");
        }
        
        String currentUserId = StpUtil.getLoginIdAsString();
        List<Group> groups = groupService.searchPublicGroups(keyword, currentUserId, limit);
        return Result.success(groups);
    }

    /**
     * 更新群组头像 - 转发到新接口
     * @deprecated 此接口已废弃，请使用 /avatar/group/{groupId} 上传头像
     */
    @Deprecated
    @PostMapping("/{groupId}/avatar")
    public Result<String> updateGroupAvatar(@PathVariable String groupId, @RequestParam("file") MultipartFile file) {
        // 转发到新的头像上传接口
        return avatarController.uploadGroupAvatar(groupId, file);
    }
}
