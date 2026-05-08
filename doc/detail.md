1.这是JavaScript数值类型的精度问题，尤其是处理大整数时。JavaScript中的Number类型使用IEEE 754标准的64位双精度浮点数表示，对于超过 2^53 - 1 的整数会有精度丢失。// 使用JSON.stringify来处理ID，确保精度不丢失
然后去掉首尾的引号得到纯数字字符串

2. sql表中有一张groups表，但groups是关键字，修改后的代码使用了反引号包裹表名：@TableName("`groups`")，这会生成正确的SQL语句：

3.redis存储：会话记录相关，消息已读情况，邮箱验证码，