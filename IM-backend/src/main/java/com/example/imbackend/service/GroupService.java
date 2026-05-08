package com.example.imbackend.service;

import com.example.imbackend.pojo.entity.Group;
import com.example.imbackend.pojo.entity.GroupMember;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.pojo.dto.GroupMemberDTO;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 群组服务接口
 */
public interface GroupService {
    
    /**
     * 创建群组
     * 
     * @param ownerId 群主ID
     * @param name 群组名称
     * @param description 群组描述
     * @param memberIds 初始成员ID列表
     * @return 创建的群组
     */
    Group createGroup(String ownerId, String name, String description, List<String> memberIds);
    
    /**
     * 获取用户加入的群组列表
     * 
     * @param userId 用户ID
     * @return 群组列表
     */
    List<Group> getUserGroups(String userId);
    
    /**
     * 获取群组信息
     * 
     * @param groupId 群组ID
     * @return 群组信息
     */
    Group getGroupById(String groupId);
    
    /**
     * 获取群组成员列表
     * 
     * @param groupId 群组ID
     * @return 群组成员列表
     */
    List<User> getGroupMembers(String groupId);
    
    /**
     * 获取带角色信息的群组成员列表
     *
     * @param groupId 群组ID
     * @return 带角色信息的成员列表
     */
    List<GroupMemberDTO> getGroupMembersWithRoles(String groupId);
    
    /**
     * 获取群组成员ID列表
     * 
     * @param groupId 群组ID
     * @return 群组成员ID列表
     */
    List<String> getGroupMemberIds(String groupId);
    
    /**
     * 退出群组
     * 
     * @param userId 用户ID
     * @param groupId 群组ID
     * @return 是否成功
     */
    boolean quitGroup(String userId, String groupId);
    
    /**
     * 检查用户是否为群组成员
     * 
     * @param userId 用户ID
     * @param groupId 群组ID
     * @return 是否为群组成员
     */
    boolean isGroupMember(String userId, String groupId);
    
    /**
     * 检查用户是否为群主或管理员
     * 
     * @param userId 用户ID
     * @param groupId 群组ID
     * @return 是否为群主或管理员
     */
    boolean isGroupOwnerOrAdmin(String userId, String groupId);
    
    /**
     * 检查用户是否为群主
     * 
     * @param userId 用户ID
     * @param groupId 群组ID
     * @return 是否为群主
     */
    boolean isGroupOwner(String userId, String groupId);
    
    /**
     * 更新群组信息
     * 
     * @param userId 操作用户ID
     * @param groupId 群组ID
     * @param name 群组名称
     * @param description 群组描述
     * @param avatarUrl 群组头像URL
     * @return 更新后的群组
     */
    Group updateGroupInfo(String userId, String groupId, String name, String description, String avatarUrl);
    
    /**
     * 添加群成员
     * 
     * @param operatorId 操作用户ID
     * @param groupId 群组ID
     * @param memberIds 要添加的成员ID列表
     * @return 添加的群成员列表
     */
    List<GroupMember> addGroupMembers(String operatorId, String groupId, List<String> memberIds);
    
    /**
     * 移除群成员
     * 
     * @param operatorId 操作用户ID
     * @param groupId 群组ID
     * @param memberId 要移除的成员ID
     * @return 是否成功
     */
    boolean removeGroupMember(String operatorId, String groupId, String memberId);
    
    /**
     * 设置/取消管理员
     * 
     * @param operatorId 操作用户ID
     * @param groupId 群组ID
     * @param memberId 目标成员ID
     * @param isAdmin 是否设为管理员
     * @return 更新后的群成员
     */
    GroupMember updateMemberRole(String operatorId, String groupId, String memberId, boolean isAdmin);
    
    /**
     * 解散群组
     * 
     * @param operatorId 操作用户ID
     * @param groupId 群组ID
     * @return 是否成功
     */
    boolean dissolveGroup(String operatorId, String groupId);
    
    /**
     * 更新群组头像
     * 
     * @param operatorId 操作用户ID
     * @param groupId 群组ID
     * @param file 头像文件
     * @return 头像URL
     */
    String updateGroupAvatar(String operatorId, String groupId, MultipartFile file);
    
    /**
     * 更新群组头像URL（OSS专用）
     * 
     * @param groupId 群组ID
     * @param avatarUrl 头像URL
     * @return 更新后的头像URL
     */
    String updateGroupAvatar(String groupId, String avatarUrl);
    
    /**
     * 根据ID查找可加入的群组
     * 
     * @param groupId 群组ID
     * @param userId 当前用户ID
     * @return 群组信息，如果群组不存在或已加入则返回null
     */
    Group searchGroupById(String groupId, String userId);
    
    /**
     * 搜索可加入的公开群组
     * 
     * @param keyword 关键词
     * @param userId 当前用户ID
     * @param limit 限制结果数量
     * @return 群组列表
     */
    List<Group> searchPublicGroups(String keyword, String userId, Integer limit);
    
    /**
     * 转让群主
     * 
     * @param operatorId 当前群主ID
     * @param groupId 群组ID
     * @param newOwnerId 新群主ID
     * @return 是否成功
     */
    boolean transferOwnership(String operatorId, String groupId, String newOwnerId);
}
