-- IM Platform Database Schema
-- Generated based on database_design.md

-- Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '用户唯一ID (雪花算法生成)',
  `username` VARCHAR(50) NOT NULL COMMENT '用户名（用于登录）',
  `password_hash` VARCHAR(255) NOT NULL COMMENT '哈希后的密码',
  `email` VARCHAR(100) NOT NULL COMMENT '邮箱（用于登录/找回密码）',
  `nickname` VARCHAR(50) NULL DEFAULT NULL COMMENT '用户昵称',
  `avatar_url` VARCHAR(255) NULL DEFAULT NULL COMMENT '用户头像URL',
  `bio` TEXT NULL DEFAULT NULL COMMENT '个人简介',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  UNIQUE INDEX `idx_username` (`username`),
  UNIQUE INDEX `idx_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户信息表';

-- Friendships Table
CREATE TABLE IF NOT EXISTS `friendships` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '关系唯一ID (雪花算法生成)',
  `user_id1` BIGINT UNSIGNED NOT NULL COMMENT '用户1的ID',
  `user_id2` BIGINT UNSIGNED NOT NULL COMMENT '用户2的ID',
  `status` ENUM('pending', 'accepted', 'blocked') NOT NULL COMMENT '关系状态',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  INDEX `idx_user_id1` (`user_id1`),
  INDEX `idx_user_id2` (`user_id2`),
  UNIQUE INDEX `idx_user1_user2` (`user_id1`, `user_id2`) -- 应用层需保证 user_id1 < user_id2
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='好友关系表';

-- Groups Table
CREATE TABLE IF NOT EXISTS `groups` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '群组唯一ID (雪花算法生成)',
  `name` VARCHAR(100) NOT NULL COMMENT '群组名称',
  `description` TEXT NULL DEFAULT NULL COMMENT '群组描述',
  `avatar_url` VARCHAR(255) NULL DEFAULT NULL COMMENT '群组头像URL',
  `owner_id` BIGINT UNSIGNED NOT NULL COMMENT '群主的用户ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '最后更新时间',
  PRIMARY KEY (`id`),
  INDEX `idx_owner_id` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群组信息表';

-- Group Members Table
CREATE TABLE IF NOT EXISTS `group_members` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '成员关系唯一ID (雪花算法生成)',
  `group_id` BIGINT UNSIGNED NOT NULL COMMENT '群组ID',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '用户ID',
  `role` ENUM('member', 'admin') NOT NULL DEFAULT 'member' COMMENT '成员角色',
  `joined_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '加入时间',
  PRIMARY KEY (`id`),
  INDEX `idx_group_id` (`group_id`),
  INDEX `idx_user_id` (`user_id`),
  UNIQUE INDEX `idx_group_user` (`group_id`, `user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='群组成员表';

-- Messages Table
CREATE TABLE IF NOT EXISTS `messages` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '消息唯一ID (雪花算法生成)',
  `sender_id` BIGINT UNSIGNED NOT NULL COMMENT '发送者用户ID',
  `receiver_id` BIGINT UNSIGNED NULL DEFAULT NULL COMMENT '接收者用户ID (私聊)',
  `group_id` BIGINT UNSIGNED NULL DEFAULT NULL COMMENT '接收群组ID (群聊)',
  `content_type` ENUM('text', 'file', 'image', 'audio', 'video') NOT NULL COMMENT '消息内容类型',
  `content` TEXT NULL DEFAULT NULL COMMENT '文本内容',
  `file_url` VARCHAR(255) NULL DEFAULT NULL COMMENT '文件/图片/音视频URL',
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (`id`),
  INDEX `idx_sender_id` (`sender_id`),
  INDEX `idx_receiver_id` (`receiver_id`),
  INDEX `idx_group_id` (`group_id`),
  INDEX `idx_sent_at` (`sent_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='聊天消息表';

-- Moments Table
CREATE TABLE IF NOT EXISTS `moments` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '动态唯一ID (雪花算法生成)',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '发布者用户ID',
  `content` TEXT NULL DEFAULT NULL COMMENT '动态文本内容',
  `image_urls` JSON NULL DEFAULT NULL COMMENT '图片URL列表 (JSON数组)',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发布时间',
  PRIMARY KEY (`id`),
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户动态表';

-- Moment Comments Table
CREATE TABLE IF NOT EXISTS `moment_comments` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '评论唯一ID (雪花算法生成)',
  `moment_id` BIGINT UNSIGNED NOT NULL COMMENT '动态ID',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '评论者用户ID',
  `content` TEXT NOT NULL COMMENT '评论内容',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  PRIMARY KEY (`id`),
  INDEX `idx_moment_id` (`moment_id`),
  INDEX `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='动态评论表';

-- Moment Likes Table
CREATE TABLE IF NOT EXISTS `moment_likes` (
  `id` BIGINT UNSIGNED NOT NULL COMMENT '点赞唯一ID (雪花算法生成)',
  `moment_id` BIGINT UNSIGNED NOT NULL COMMENT '动态ID',
  `user_id` BIGINT UNSIGNED NOT NULL COMMENT '点赞者用户ID',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '点赞时间',
  PRIMARY KEY (`id`),
  INDEX `idx_moment_id` (`moment_id`),
  INDEX `idx_user_id` (`user_id`),
  UNIQUE INDEX `idx_moment_user` (`moment_id`, `user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='动态点赞表';