package com.example.imbackend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.imbackend.pojo.entity.GroupMember;
import org.apache.ibatis.annotations.Mapper;

/**
 * 群组成员Mapper接口
 */
@Mapper
public interface GroupMemberMapper extends BaseMapper<GroupMember> {
}
