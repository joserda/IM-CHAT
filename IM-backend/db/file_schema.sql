-- 文件表
CREATE TABLE IF NOT EXISTS `files` (
  `id` VARCHAR(64) NOT NULL COMMENT 'ID',
  `file_name` VARCHAR(255) NOT NULL COMMENT '文件名',
  `content_type` VARCHAR(100) NOT NULL COMMENT '文件类型',
  `file_size` BIGINT NOT NULL COMMENT '文件大小(字节)',
  `file_data` MEDIUMBLOB NOT NULL COMMENT '文件二进制数据',
  `file_type` VARCHAR(20) NOT NULL COMMENT '文件类型(avatar/attachment)',
  `owner_id` VARCHAR(64) NOT NULL COMMENT '所有者ID',
  `owner_type` VARCHAR(20) NOT NULL COMMENT '所有者类型(user/group)',
  `created_at` DATETIME NOT NULL COMMENT '创建时间',
  PRIMARY KEY (`id`),
  INDEX `idx_owner` (`owner_id`, `owner_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='文件存储表'; 