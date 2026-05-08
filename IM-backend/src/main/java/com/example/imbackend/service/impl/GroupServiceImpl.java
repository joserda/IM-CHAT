package com.example.imbackend.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.imbackend.pojo.entity.Group;
import com.example.imbackend.pojo.entity.GroupMember;
import com.example.imbackend.pojo.entity.User;
import com.example.imbackend.pojo.dto.GroupMemberDTO;
import com.example.imbackend.mapper.GroupMapper;
import com.example.imbackend.mapper.GroupMemberMapper;
import com.example.imbackend.mapper.UserMapper;
import com.example.imbackend.service.GroupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 群组服务实现类
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GroupServiceImpl implements GroupService {

    private final GroupMapper groupMapper;
    private final GroupMemberMapper groupMemberMapper;
    private final UserMapper userMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public Group createGroup(String ownerId, String name, String description, List<String> memberIds) {
        // 创建群组
        Group group = new Group();
        group.setName(name);
        group.setDescription(description);
        group.setOwnerId(ownerId);
        group.setCreatedAt(LocalDateTime.now());
        group.setUpdatedAt(LocalDateTime.now());
        
        groupMapper.insert(group);
        
        // 添加群主为群成员（owner角色）
        GroupMember ownerMember = new GroupMember();
        ownerMember.setGroupId(group.getId());
        ownerMember.setUserId(ownerId);
        ownerMember.setRole("owner");
        ownerMember.setJoinedAt(LocalDateTime.now());
        
        groupMemberMapper.insert(ownerMember);
        
        // 添加初始成员
        if (memberIds != null && !memberIds.isEmpty()) {
            for (String memberId : memberIds) {
                // 排除群主自己
                if (!memberId.equals(ownerId)) {
                    GroupMember member = new GroupMember();
                    member.setGroupId(group.getId());
                    member.setUserId(memberId);
                    member.setRole("member");
                    member.setJoinedAt(LocalDateTime.now());
                    
                    groupMemberMapper.insert(member);
                }
            }
        }
        
        return group;
    }

    @Override
    public List<Group> getUserGroups(String userId) {
        // 查询用户加入的所有群组ID
        LambdaQueryWrapper<GroupMember> memberQueryWrapper = new LambdaQueryWrapper<>();
        memberQueryWrapper.eq(GroupMember::getUserId, userId);
        
        List<GroupMember> groupMembers = groupMemberMapper.selectList(memberQueryWrapper);
        
        if (groupMembers.isEmpty()) {
            return new ArrayList<>();
        }
        
        // 提取群组ID列表
        List<String> groupIds = groupMembers.stream()
                .map(GroupMember::getGroupId)
                .collect(Collectors.toList());
        
        // 查询群组信息
        LambdaQueryWrapper<Group> groupQueryWrapper = new LambdaQueryWrapper<>();
        groupQueryWrapper.in(Group::getId, groupIds);
        
        return groupMapper.selectList(groupQueryWrapper);
    }

    @Override
    public Group getGroupById(String groupId) {
        return groupMapper.selectById(groupId);
    }

    @Override
    public List<User> getGroupMembers(String groupId) {
        // 查询群组所有成员ID
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId);
        
        List<GroupMember> groupMembers = groupMemberMapper.selectList(queryWrapper);
        
        if (groupMembers.isEmpty()) {
            return new ArrayList<>();
        }
        
        // 提取用户ID列表
        List<String> userIds = groupMembers.stream()
                .map(GroupMember::getUserId)
                .collect(Collectors.toList());
        
        // 查询用户信息
        LambdaQueryWrapper<User> userQueryWrapper = new LambdaQueryWrapper<>();
        userQueryWrapper.in(User::getId, userIds);
        
        return userMapper.selectList(userQueryWrapper);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean quitGroup(String userId, String groupId) {
        // 检查用户是否为群组成员
        if (!isGroupMember(userId, groupId)) {
            throw new IllegalArgumentException("您不是该群组成员");
        }
        
        // 检查用户是否为群主
        if (isGroupOwner(userId, groupId)) {
            throw new IllegalArgumentException("群主不能直接退出群组，请先转让群主或解散群组");
        }
        
        // 删除群组成员记录
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, userId);
        
        return groupMemberMapper.delete(queryWrapper) > 0;
    }

    @Override
    public boolean isGroupMember(String userId, String groupId) {
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, userId);
        
        return groupMemberMapper.selectCount(queryWrapper) > 0;
    }

    @Override
    public boolean isGroupOwnerOrAdmin(String userId, String groupId) {
        // 检查是否为群主
        if (isGroupOwner(userId, groupId)) {
            return true;
        }
        
        // 检查是否为管理员
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, userId)
                .and(wrapper -> wrapper.eq(GroupMember::getRole, "admin")
                               .or()
                               .eq(GroupMember::getRole, "owner"));
        
        return groupMemberMapper.selectCount(queryWrapper) > 0;
    }

    @Override
    public boolean isGroupOwner(String userId, String groupId) {
        // 检查是否有群主角色
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, userId)
                .eq(GroupMember::getRole, "owner");
        
        return groupMemberMapper.selectCount(queryWrapper) > 0;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public Group updateGroupInfo(String userId, String groupId, String name, String description, String avatarUrl) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查用户是否为群主或管理员
        if (!isGroupOwnerOrAdmin(userId, groupId)) {
            throw new IllegalArgumentException("您不是群主或管理员，无权更新群组信息");
        }
        
        // 更新群组信息
        if (name != null && !name.isEmpty()) {
            group.setName(name);
        }
        
        if (description != null) {
            group.setDescription(description);
        }
        
        if (avatarUrl != null && !avatarUrl.isEmpty()) {
            group.setAvatarUrl(avatarUrl);
        }
        
        group.setUpdatedAt(LocalDateTime.now());
        
        groupMapper.updateById(group);
        
        return group;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<GroupMember> addGroupMembers(String operatorId, String groupId, List<String> memberIds) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        List<GroupMember> addedMembers = new ArrayList<>();
        
        // 如果memberIds为空，表示用户自己要加入群组
        if (memberIds == null || memberIds.isEmpty()) {
            // 检查用户是否已经是群成员
            if (isGroupMember(operatorId, groupId)) {
                throw new IllegalArgumentException("您已经是该群组成员");
            }
            
            // 添加自己为群成员
            GroupMember member = new GroupMember();
            member.setGroupId(groupId);
            member.setUserId(operatorId);
            member.setRole("member");
            member.setJoinedAt(LocalDateTime.now());
            
            groupMemberMapper.insert(member);
            addedMembers.add(member);
            
            return addedMembers;
        }
        
        // 添加其他成员 - 需要操作者是管理员或群主
        // 检查操作用户是否为群主或管理员
        if (!isGroupOwnerOrAdmin(operatorId, groupId)) {
            throw new IllegalArgumentException("您不是群主或管理员，无权添加群成员");
        }
        
        for (String memberId : memberIds) {
            // 检查用户是否存在
            User user = userMapper.selectById(memberId);
            if (user == null) {
                continue;
            }
            
            // 检查用户是否已经是群成员
            if (isGroupMember(memberId, groupId)) {
                continue;
            }
            
            // 添加群成员
            GroupMember member = new GroupMember();
            member.setGroupId(groupId);
            member.setUserId(memberId);
            member.setRole("member");
            member.setJoinedAt(LocalDateTime.now());
            
            groupMemberMapper.insert(member);
            
            addedMembers.add(member);
        }
        
        return addedMembers;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean removeGroupMember(String operatorId, String groupId, String memberId) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查操作用户是否为群主或管理员
        if (!isGroupOwnerOrAdmin(operatorId, groupId)) {
            throw new IllegalArgumentException("您不是群主或管理员，无权移除群成员");
        }
        
        // 检查要移除的用户是否为群成员
        if (!isGroupMember(memberId, groupId)) {
            throw new IllegalArgumentException("该用户不是群成员");
        }
        
        // 不能移除自己
        if (operatorId.equals(memberId)) {
            throw new IllegalArgumentException("不能移除自己，如需退出群组请使用退出功能");
        }
        
        // 查询要移除成员的角色
        LambdaQueryWrapper<GroupMember> memberQueryWrapper = new LambdaQueryWrapper<>();
        memberQueryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, memberId);
        GroupMember targetMember = groupMemberMapper.selectOne(memberQueryWrapper);
        
        // 查询操作者的角色
        LambdaQueryWrapper<GroupMember> operatorQueryWrapper = new LambdaQueryWrapper<>();
        operatorQueryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, operatorId);
        GroupMember operatorMember = groupMemberMapper.selectOne(operatorQueryWrapper);
        
        // 权限检查
        // 1. 群主可以踢出所有人
        if (operatorMember.getRole().equals("owner")) {
            // 允许继续操作
        } 
        // 2. 管理员只能踢出普通成员
        else if (operatorMember.getRole().equals("admin")) {
            // 不能踢出群主
            if (targetMember.getRole().equals("owner")) {
                throw new IllegalArgumentException("管理员无权移除群主");
            }
            
            // 不能踢出其他管理员
            if (targetMember.getRole().equals("admin")) {
                throw new IllegalArgumentException("管理员无权移除其他管理员");
            }
        }
        
        // 移除群成员
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, memberId);
        
        return groupMemberMapper.delete(queryWrapper) > 0;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public GroupMember updateMemberRole(String operatorId, String groupId, String memberId, boolean isAdmin) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查操作用户是否为群主
        if (!isGroupOwner(operatorId, groupId)) {
            throw new IllegalArgumentException("只有群主可以设置或取消管理员");
        }
        
        // 检查要设置的用户是否为群成员
        if (!isGroupMember(memberId, groupId)) {
            throw new IllegalArgumentException("该用户不是群成员");
        }
        
        // 不能修改自己的角色
        if (operatorId.equals(memberId)) {
            throw new IllegalArgumentException("不能修改自己的角色");
        }
        
        // 查询群成员记录
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, memberId);
        
        GroupMember member = groupMemberMapper.selectOne(queryWrapper);
        
        // 检查是否为群主，群主不能被降级
        if (member.getRole().equals("owner")) {
            throw new IllegalArgumentException("不能修改群主角色");
        }
        
        // 更新角色
        member.setRole(isAdmin ? "admin" : "member");
        
        groupMemberMapper.updateById(member);
        
        return member;
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean dissolveGroup(String operatorId, String groupId) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查操作用户是否为群主
        if (!isGroupOwner(operatorId, groupId)) {
            throw new IllegalArgumentException("只有群主可以解散群组");
        }
        
        // 删除群组成员
        LambdaQueryWrapper<GroupMember> memberQueryWrapper = new LambdaQueryWrapper<>();
        memberQueryWrapper.eq(GroupMember::getGroupId, groupId);
        
        groupMemberMapper.delete(memberQueryWrapper);
        
        // 删除群组
        groupMapper.deleteById(groupId);
        
        return true;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String updateGroupAvatar(String operatorId, String groupId, MultipartFile file) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查用户是否为群主或管理员
        if (!isGroupOwnerOrAdmin(operatorId, groupId)) {
            throw new IllegalArgumentException("您不是群主或管理员，无权更新群组头像");
        }
        
        // 注意：此方法现在由AvatarController调用OssService实现上传
        // 这里直接抛出异常，提示应当使用新方法
        throw new UnsupportedOperationException("此方法已被替换，请使用OssService上传头像");
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public String updateGroupAvatar(String groupId, String avatarUrl) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 更新头像URL
        group.setAvatarUrl(avatarUrl);
        group.setUpdatedAt(LocalDateTime.now());
        groupMapper.updateById(group);
        
        log.info("群组{}头像已更新: {}", groupId, avatarUrl);
        return avatarUrl;
    }
    
    @Override
    public List<String> getGroupMemberIds(String groupId) {
        // 查询群组所有成员ID
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId);
        
        List<GroupMember> groupMembers = groupMemberMapper.selectList(queryWrapper);
        
        if (groupMembers.isEmpty()) {
            return new ArrayList<>();
        }
        
        // 提取并返回用户ID列表
        return groupMembers.stream()
                .map(GroupMember::getUserId)
                .collect(Collectors.toList());
    }

    @Override
    public Group searchGroupById(String groupId, String userId) {
        // 1. 查询群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            return null;
        }
        
        // 2. 检查用户是否已经是该群组成员
        boolean isMember = isGroupMember(userId, groupId);
        if (isMember) {
            return null; // 已是成员，不需要加入
        }
        
        // 3. 返回群组信息，让用户选择是否加入
        return group;
    }
    
    @Override
    public List<Group> searchPublicGroups(String keyword, String userId, Integer limit) {
        // 如果未指定limit，设置默认值为10
        if (limit == null || limit <= 0) {
            limit = 10;
        }
        
        // 1. 根据关键词模糊搜索群组名称或描述
        LambdaQueryWrapper<Group> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.like(Group::getName, keyword)
                   .or()
                   .like(Group::getDescription, keyword);
        
        // 2. 查询满足条件的群组
        List<Group> groups = groupMapper.selectList(queryWrapper);
        
        // 3. 过滤掉用户已加入的群组
        if (groups != null && !groups.isEmpty()) {
            // 查询用户已加入的群组ID列表
            LambdaQueryWrapper<GroupMember> memberQueryWrapper = new LambdaQueryWrapper<>();
            memberQueryWrapper.eq(GroupMember::getUserId, userId)
                            .select(GroupMember::getGroupId);
            List<GroupMember> members = groupMemberMapper.selectList(memberQueryWrapper);
            List<String> joinedGroupIds = members.stream()
                                               .map(GroupMember::getGroupId)
                                               .collect(Collectors.toList());
            
            // 过滤并限制结果数量
            groups = groups.stream()
                    .filter(group -> !joinedGroupIds.contains(group.getId()))
                    .limit(limit)
                    .collect(Collectors.toList());
        }
        
        return groups;
    }

    @Override
    public List<GroupMemberDTO> getGroupMembersWithRoles(String groupId) {
        // 查询群组所有成员记录
        LambdaQueryWrapper<GroupMember> queryWrapper = new LambdaQueryWrapper<>();
        queryWrapper.eq(GroupMember::getGroupId, groupId);
        
        List<GroupMember> groupMembers = groupMemberMapper.selectList(queryWrapper);
        
        if (groupMembers.isEmpty()) {
            return new ArrayList<>();
        }
        
        // 提取用户ID列表
        List<String> userIds = groupMembers.stream()
                .map(GroupMember::getUserId)
                .collect(Collectors.toList());
        
        // 查询用户信息
        LambdaQueryWrapper<User> userQueryWrapper = new LambdaQueryWrapper<>();
        userQueryWrapper.in(User::getId, userIds);
        
        List<User> users = userMapper.selectList(userQueryWrapper);
        
        // 创建用户ID到用户对象的映射，方便后续查找
        Map<String, User> userMap = new HashMap<>();
        for (User user : users) {
            userMap.put(user.getId(), user);
        }
        
        // 构建带角色信息的用户列表
        return groupMembers.stream()
                .filter(member -> userMap.containsKey(member.getUserId()))
                .map(member -> GroupMemberDTO.fromUserAndMember(userMap.get(member.getUserId()), member))
                .collect(Collectors.toList());
    }
    
    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean transferOwnership(String operatorId, String groupId, String newOwnerId) {
        // 检查群组是否存在
        Group group = groupMapper.selectById(groupId);
        if (group == null) {
            throw new IllegalArgumentException("群组不存在");
        }
        
        // 检查操作用户是否为群主
        if (!isGroupOwner(operatorId, groupId)) {
            throw new IllegalArgumentException("只有群主可以转让群主权限");
        }
        
        // 检查新群主是否为群成员
        if (!isGroupMember(newOwnerId, groupId)) {
            throw new IllegalArgumentException("被转让用户不是群成员");
        }
        
        // 查询当前群主信息
        LambdaQueryWrapper<GroupMember> ownerQueryWrapper = new LambdaQueryWrapper<>();
        ownerQueryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, operatorId)
                .eq(GroupMember::getRole, "owner");
        GroupMember currentOwner = groupMemberMapper.selectOne(ownerQueryWrapper);
        
        if (currentOwner == null) {
            throw new IllegalArgumentException("当前群主信息异常");
        }
        
        // 查询新群主成员信息
        LambdaQueryWrapper<GroupMember> newOwnerQueryWrapper = new LambdaQueryWrapper<>();
        newOwnerQueryWrapper.eq(GroupMember::getGroupId, groupId)
                .eq(GroupMember::getUserId, newOwnerId);
        GroupMember newOwner = groupMemberMapper.selectOne(newOwnerQueryWrapper);
        
        if (newOwner == null) {
            throw new IllegalArgumentException("新群主成员信息异常");
        }
        
        // 修改角色
        currentOwner.setRole("admin"); // 将当前群主变为管理员
        newOwner.setRole("owner"); // 将新成员变为群主
        
        // 更新数据库
        groupMemberMapper.updateById(currentOwner);
        groupMemberMapper.updateById(newOwner);
        
        // 更新Group表中的ownerId
        group.setOwnerId(newOwnerId);
        group.setUpdatedAt(LocalDateTime.now());
        groupMapper.updateById(group);
        
        return true;
    }
}
