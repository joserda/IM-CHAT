# IM 平台数据库设计文档

本文档定义了 IM 平台项目所需的 MySQL 数据表结构以及 Redis 的使用建议。

## MySQL 数据表设计

**注意：** 根据要求，所有表均不使用外键约束，关联关系通过应用程序逻辑维护。

### 1. 用户表 (`users`)

存储用户信息。

| 字段名         | 数据类型        | 约束/索引        | 描述                 |
| -------------- | --------------- | ---------------- | -------------------- |
| `id`           | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 用户唯一ID           |
| `username`     | VARCHAR(50)     | UNIQUE           | 用户名（用于登录）   |
| `password_hash`| VARCHAR(255)    | NOT NULL         | 哈希后的密码         |
| `email`        | VARCHAR(100)    | UNIQUE           | 邮箱（用于登录/找回密码） |
| `nickname`     | VARCHAR(50)     | NULL             | 用户昵称             |
| `avatar_url`   | VARCHAR(255)    | NULL             | 用户头像URL          |
| `bio`          | TEXT            | NULL             | 个人简介             |
| `created_at`   | DATETIME        | DEFAULT CURRENT_TIMESTAMP | 创建时间             |
| `updated_at`   | DATETIME        | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 最后更新时间         |

### 2. 好友关系表 (`friendships`)

存储用户之间的好友关系。

| 字段名       | 数据类型        | 约束/索引        | 描述                 |
| ------------ | --------------- | ---------------- | -------------------- |
| `id`         | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 关系唯一ID           |
| `user_id1`   | BIGINT UNSIGNED | NOT NULL, INDEX  | 用户1的ID            |
| `user_id2`   | BIGINT UNSIGNED | NOT NULL, INDEX  | 用户2的ID            |
| `status`     | ENUM('pending', 'accepted', 'blocked') | NOT NULL | 关系状态             |
| `created_at` | DATETIME        | DEFAULT CURRENT_TIMESTAMP | 创建时间             |

*注：* `user_id1` 和 `user_id2` 的组合应保持唯一性，建议在应用层保证 `user_id1 < user_id2`。

### 3. 群组表 (`groups`)

存储群聊信息。

| 字段名        | 数据类型        | 约束/索引        | 描述                 |
| ------------- | --------------- | ---------------- | -------------------- |
| `id`          | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 群组唯一ID           |
| `name`        | VARCHAR(100)    | NOT NULL         | 群组名称             |
| `description` | TEXT            | NULL             | 群组描述             |
| `avatar_url`  | VARCHAR(255)    | NULL             | 群组头像URL          |
| `owner_id`    | BIGINT UNSIGNED | NOT NULL, INDEX  | 群主的用户ID         |
| `created_at`  | DATETIME        | DEFAULT CURRENT_TIMESTAMP | 创建时间             |
| `updated_at`  | DATETIME        | DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | 最后更新时间         |

### 4. 群组成员表 (`group_members`)

存储用户和群组的关联关系。

| 字段名      | 数据类型        | 约束/索引        | 描述                 |
| ----------- | --------------- | ---------------- | -------------------- |
| `id`        | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 成员关系唯一ID       |
| `group_id`  | BIGINT UNSIGNED | NOT NULL, INDEX  | 群组ID               |
| `user_id`   | BIGINT UNSIGNED | NOT NULL, INDEX  | 用户ID               |
| `role`      | ENUM('member', 'admin') | NOT NULL DEFAULT 'member' | 成员角色             |
| `joined_at` | DATETIME        | DEFAULT CURRENT_TIMESTAMP | 加入时间             |

*注：* `group_id` 和 `user_id` 的组合应具有唯一性约束 (UNIQUE INDEX)。

### 5. 消息表 (`messages`)

存储聊天消息（包括私聊和群聊）。

| 字段名         | 数据类型        | 约束/索引        | 描述                 |
| -------------- | --------------- | ---------------- | -------------------- |
| `id`           | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 消息唯一ID           |
| `sender_id`    | BIGINT UNSIGNED | NOT NULL, INDEX  | 发送者用户ID         |
| `receiver_id`  | BIGINT UNSIGNED | NULL, INDEX      | 接收者用户ID (私聊)  |
| `group_id`     | BIGINT UNSIGNED | NULL, INDEX      | 接收群组ID (群聊)  |
| `content_type` | ENUM('text', 'file', 'image', 'audio', 'video') | NOT NULL | 消息内容类型         |
| `content`      | TEXT            | NULL             | 文本内容             |
| `file_url`     | VARCHAR(255)    | NULL             | 文件/图片/音视频URL  |
| `sent_at`      | DATETIME        | DEFAULT CURRENT_TIMESTAMP, INDEX | 发送时间             |

*注：* `receiver_id` 和 `group_id` 必须有一个为 NULL，另一个不为 NULL。

### 6. 动态表 (`moments`)

存储用户发布的动态。

| 字段名       | 数据类型        | 约束/索引        | 描述                 |
| ------------ | --------------- | ---------------- | -------------------- |
| `id`         | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 动态唯一ID           |
| `user_id`    | BIGINT UNSIGNED | NOT NULL, INDEX  | 发布者用户ID         |
| `content`    | TEXT            | NULL             | 动态文本内容         |
| `image_urls` | JSON            | NULL             | 图片URL列表 (JSON数组) |
| `created_at` | DATETIME        | DEFAULT CURRENT_TIMESTAMP, INDEX | 发布时间             |

### 7. 动态评论表 (`moment_comments`)

存储对动态的评论。

| 字段名       | 数据类型        | 约束/索引        | 描述                 |
| ------------ | --------------- | ---------------- | -------------------- |
| `id`         | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 评论唯一ID           |
| `moment_id`  | BIGINT UNSIGNED | NOT NULL, INDEX  | 动态ID               |
| `user_id`    | BIGINT UNSIGNED | NOT NULL, INDEX  | 评论者用户ID         |
| `content`    | TEXT            | NOT NULL         | 评论内容             |
| `created_at` | DATETIME        | DEFAULT CURRENT_TIMESTAMP | 评论时间             |

### 8. 动态点赞表 (`moment_likes`)

存储对动态的点赞记录。

| 字段名       | 数据类型        | 约束/索引        | 描述                 |
| ------------ | --------------- | ---------------- | -------------------- |
| `id`         | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 点赞唯一ID           |
| `moment_id`  | BIGINT UNSIGNED | NOT NULL, INDEX  | 动态ID               |
| `user_id`    | BIGINT UNSIGNED | NOT NULL, INDEX  | 点赞者用户ID         |
| `created_at` | DATETIME        | DEFAULT CURRENT_TIMESTAMP | 点赞时间             |

*注：* `moment_id` 和 `user_id` 的组合应具有唯一性约束 (UNIQUE INDEX)。

## Redis 使用建议

Redis 用于缓存常用数据和存储临时状态，以提高性能和响应速度。

1.  **用户会话/Token 存储:**
    *   **Key:** `session:{user_id}` 或 `token:{token_value}`
    *   **Value:** 用户 Session 信息或 Token 有效性标志。
    *   **Type:** String / Hash
    *   **Purpose:** 快速验证用户登录状态 (Sa-Token/JWT)。

2.  **用户在线状态:**
    *   **Key:** `online_status:{user_id}`
    *   **Value:** `1` (在线) / `0` (离线)
    *   **Type:** String (Set with EXpire)
    *   **Purpose:** 实时显示好友/群成员在线状态。

3.  **未读消息计数:**
    *   **Key:** `unread:user:{user_id}:chat:{other_user_id}` (私聊)
    *   **Key:** `unread:user:{user_id}:group:{group_id}` (群聊)
    *   **Value:** 未读消息数量
    *   **Type:** String (INCR/DECR)
    *   **Purpose:** 在消息列表页快速显示未读数。

4.  **邮箱验证码/密码重置 Token:**
    *   **Key:** `verify_code:email:{email}`
    *   **Key:** `reset_token:{token_value}`
    *   **Value:** 验证码 / 用户 ID
    *   **Type:** String (Set with EXpire)
    *   **Purpose:** 存储有时效性的验证信息。

5.  **数据缓存:**
    *   **Key:** `cache:user:{user_id}`
    *   **Key:** `cache:group:{group_id}`
    *   **Value:** 用户信息 / 群组信息 (JSON String)
    *   **Type:** String
    *   **Purpose:** 缓存不经常变动但读取频繁的数据，减少数据库压力。

6.  **分布式锁 (可选):**
    *   **Key:** `lock:{resource_name}:{resource_id}`
    *   **Value:** 锁持有者标识
    *   **Type:** String (Set NX EX)
    *   **Purpose:** 用于并发控制，例如防止重复创建群聊或添加好友。

7.  **消息推送/队列 (可选):**
    *   **Key:** `message_queue:{user_id}`
    *   **Value:** 待推送的消息 ID 或内容
    *   **Type:** List / Stream
    *   **Purpose:** 异步处理消息推送，解耦消息发送和接收。