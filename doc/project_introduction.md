背景：一个IM聊天 app
技术栈选用：
1. 前端：uniapp，vue，pinia，app相关ui组件，Javascript
2. 后端：springboot，netty，MySQL，mybatisplus，SMTP协议，redis，sa-token，jwt，阿里云OSS
部分相关功能：
1. 用户模块：登录注册（有密码登录和邮箱验证码登录），找回密码（通过SMTP协议发送邮件找回），修改个人信息，退出登录等
2. 好友与群聊模块：创建，加入和踢出群聊（只有群聊创建人和管理员才有权限踢出群聊），添加和删除好友，搜索好友和群聊等
3. 聊天模块：群聊和与好友聊天，聊天内容可发送文件，查找聊天记录等
4. 动态模块：发布动态（动态内容可包含图片），删除动态，评论，点赞，转发给好友等
开发环境：
1. 前端：uniapp，vue3，pinia，vite，app相关ui组件，Javascript
2. 后端：JDK21, springboot3, redis5, mysql8, netty4, mybatisplus3.5