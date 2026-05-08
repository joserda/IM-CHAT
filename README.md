# IM-CHAT - 即时通讯平台

基于 Spring Boot 3 + uni-app 开发的跨平台即时通讯应用，支持私聊、群聊、朋友圈、文件传输等功能。

## 项目结构

```
IM-platform/
├── IM-backend/          # 后端服务 (Spring Boot 3)
├── IM-frontend/         # 前端应用 (uni-app + Vue 3)
├── doc/                 # 项目文档
└── html/                # 静态页面原型
```

## 技术栈

### 后端
| 技术 | 版本/说明 |
|------|----------|
| JDK | 21 |
| Spring Boot | 3.x |
| MySQL | 8.0 |
| Redis | 5.x |
| MyBatis-Plus | 3.5 |
| Netty | 4.x (WebSocket) |
| Sa-Token | 认证鉴权 + JWT |
| 阿里云 OSS | 文件/图片存储 |
| SMTP | QQ邮箱 (验证码/找回密码) |

### 前端
| 技术 | 说明 |
|------|------|
| uni-app | 跨平台框架 |
| Vue 3 | 组合式 API |
| Vite | 构建工具 |
| Pinia | 状态管理 |
| Font Awesome | 图标库 |

## 功能特性

### 用户模块
- 密码登录 / 邮箱验证码登录
- 用户注册
- 邮箱验证码找回密码
- 个人信息编辑（昵称、简介）
- 头像上传（阿里云 OSS）
- 修改密码

### 好友模块
- 搜索用户（用户名/邮箱）
- 发送好友请求
- 处理好友请求（接受/拒绝）
- 好友列表
- 待处理请求列表
- 删除好友

### 消息模块
- 私聊消息（WebSocket 实时推送）
- 群聊消息
- 文件消息（图片/文件上传至 OSS）
- 消息已读/未读状态
- 未读消息计数
- 历史消息查询

### 群组模块
- 创建群组
- 搜索/加入群组
- 群成员管理（添加/移除）
- 成员角色管理（管理员/普通成员）
- 群主转让
- 退出/解散群组
- 群组信息编辑
- 群头像上传

### 朋友圈模块
- 发布动态（支持图片）
- 动态列表
- 动态详情
- 点赞/取消点赞
- 评论
- 删除动态/评论

### 会话模块
- 会话列表（私聊/群聊）
- 会话已读标记
- 删除会话

## 快速开始

### 环境要求
- JDK 21
- MySQL 8.0+
- Redis 5.x+
- Node.js 16+
- HBuilderX（uni-app 开发）

### 后端启动

**1. 创建数据库并导入表结构**
```bash
cd IM-backend/db
mysql -u root -p < schema.sql
mysql -u root -p < file_schema.sql
```

**2. 修改配置文件** `IM-backend/src/main/resources/application.yml`
```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/im-sys?serverTimezone=Asia/Shanghai&useUnicode=true&characterEncoding=utf-8
    username: root
    password: 123456

  data:
    redis:
      host: localhost
      port: 6379

  mail:
    host: smtp.qq.com
    port: 587
    username: your_email@qq.com
    password: your_smtp_auth_code

# 阿里云 OSS（通过环境变量配置）
aliyun:
  oss:
    endpoint: ${OSS_ENDPOINT}
    accessKeyId: ${OSS_ACCESS_KEY_ID}
    accessKeySecret: ${OSS_ACCESS_KEY_SECRET}
    bucketName: ${OSS_BUCKET_NAME}
```

**3. 启动服务**
```bash
cd IM-backend
./mvnw spring-boot:run
```

服务启动后：
- HTTP API: `http://localhost:8080/api`
- WebSocket: `ws://localhost:8888/ws`

### 前端启动

**1. 安装依赖**
```bash
cd IM-frontend
npm install
```

**2. 使用 HBuilderX 运行**
- 导入 `IM-frontend` 目录
- 运行 → 运行到浏览器（H5）
- 或运行 → 运行到手机/模拟器（App）

## API 概览

Base URL: `http://localhost:8080/api`

### 认证 `/auth`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/auth/register` | 用户注册 |
| POST | `/auth/login` | 密码登录 |
| POST | `/auth/login-with-code` | 验证码登录 |
| POST | `/auth/logout` | 退出登录 |
| POST | `/auth/request-email-code` | 请求邮箱验证码 |
| POST | `/auth/verify-code` | 校验验证码 |
| POST | `/auth/reset-password` | 重置密码 |

### 用户 `/users`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/users/current` | 获取当前用户信息 |
| GET | `/users/{userId}` | 获取指定用户信息 |
| PUT | `/users/update` | 更新个人信息 |
| PUT | `/users/password` | 修改密码 |
| POST | `/users/avatar` | 上传头像 |

### 好友 `/friendships`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/friendships/search` | 搜索用户 |
| POST | `/friendships/request` | 发送好友请求 |
| POST | `/friendships/handle` | 处理好友请求 |
| GET | `/friendships/list` | 好友列表 |
| GET | `/friendships/requests` | 待处理请求 |
| POST | `/friendships/update-status` | 更新好友状态 |

### 消息 `/messages`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/messages/private` | 发送私聊消息 |
| POST | `/messages/private/file` | 发送私聊文件 |
| POST | `/messages/group/file` | 发送群聊文件 |
| GET | `/messages/private/history` | 私聊历史消息 |
| POST | `/messages/private/read` | 标记私聊已读 |
| POST | `/messages/group/read` | 标记群聊已读 |
| GET | `/messages/unread/total` | 总未读数 |

### 群组 `/groups`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/groups` | 创建群组 |
| GET | `/groups` | 群组列表 |
| GET | `/groups/{groupId}` | 群组详情 |
| PUT | `/groups/{groupId}` | 编辑群组 |
| DELETE | `/groups/{groupId}` | 解散群组 |
| GET | `/groups/{groupId}/members` | 群成员列表 |
| POST | `/groups/{groupId}/members` | 添加成员 |
| DELETE | `/groups/{groupId}/members/{memberId}` | 移除成员 |
| PUT | `/groups/{groupId}/members/{memberId}/role` | 修改成员角色 |
| POST | `/groups/{groupId}/transfer-ownership/{newOwnerId}` | 转让群主 |
| POST | `/groups/{groupId}/quit` | 退出群组 |
| POST | `/groups/{groupId}/messages` | 发送群消息 |
| GET | `/groups/{groupId}/messages` | 群消息记录 |
| GET | `/groups/search` | 搜索群组 |
| POST | `/groups/{groupId}/avatar` | 上传群头像 |

### 朋友圈 `/moments`
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/moments` | 发布动态 |
| GET | `/moments` | 动态列表 |
| GET | `/moments/{momentId}` | 动态详情 |
| DELETE | `/moments/{momentId}` | 删除动态 |
| POST | `/moments/{momentId}/like` | 点赞/取消 |
| POST | `/moments/{momentId}/comment` | 评论 |
| GET | `/moments/{momentId}/likes` | 点赞列表 |
| GET | `/moments/{momentId}/comments` | 评论列表 |
| DELETE | `/moments/comments/{commentId}` | 删除评论 |
| POST | `/moments/upload/images` | 上传动态图片 |

### 会话 `/conversations`
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/conversations` | 会话列表 |
| POST | `/conversations/private` | 创建私聊会话 |
| POST | `/conversations/group` | 创建群聊会话 |
| PUT | `/conversations/{type}/{targetId}/read` | 标记已读 |
| DELETE | `/conversations/{type}/{targetId}` | 删除会话 |

## 数据库设计

| 表名 | 说明 |
|------|------|
| `users` | 用户表 |
| `friendships` | 好友关系表 |
| `groups` | 群组表 |
| `group_members` | 群成员表 |
| `messages` | 消息表 |
| `moments` | 朋友圈动态表 |
| `moment_likes` | 动态点赞表 |
| `moment_comments` | 动态评论表 |

> 详见 [数据库设计文档](doc/database_design.md)

## 项目文档

- [项目简介](doc/project_introduction.md)
- [后端开发需求文档](doc/backend_requirements.md)
- [数据库设计](doc/database_design.md)
- [项目详细介绍](doc/detail.md)
- [前端开发文档](doc/前端文档/前端开发文档.md)
- [前端开发规范](doc/前端文档/前端开发规范文档.md)

## 许可证

[MIT](LICENSE)
