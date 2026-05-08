package com.example.imbackend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.imbackend.pojo.entity.Moment;
import org.apache.ibatis.annotations.Mapper;

/**
 * 动态Mapper接口
 */
@Mapper
public interface MomentMapper extends BaseMapper<Moment> {
}
