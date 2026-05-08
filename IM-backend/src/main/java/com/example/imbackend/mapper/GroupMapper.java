package com.example.imbackend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.imbackend.pojo.entity.Group;
import org.apache.ibatis.annotations.Mapper;

/**
 * 群组Mapper接口
 */
@Mapper
public interface GroupMapper extends BaseMapper<Group> {
}
