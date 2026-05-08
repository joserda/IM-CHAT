package com.example.imbackend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.imbackend.pojo.entity.UserGroup;
import org.apache.ibatis.annotations.Mapper;

/**
 * 用户群组Mapper接口
 */
@Mapper
public interface UserGroupMapper extends BaseMapper<UserGroup> {
} 