package com.example.imbackend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.imbackend.pojo.entity.MomentComment;
import org.apache.ibatis.annotations.Mapper;

/**
 * 动态评论Mapper接口
 */
@Mapper
public interface MomentCommentMapper extends BaseMapper<MomentComment> {
}
