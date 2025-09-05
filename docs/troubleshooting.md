# 故障排除指南

## 登录和认证问题

### 问题：无法访问网站内容，但看不到登录页面

**症状**：
- 访问网站时显示空白页面
- 无法看到侧边栏导航
- 无法进入登录页面

**原因**：
浏览器可能缓存了无效的登录令牌

**解决方案**：

1. **清除浏览器缓存**
   - 访问 `/clear-auth` 页面：`http://您的域名/clear-auth`
   - 页面会自动清除所有登录状态并重定向到欢迎页

2. **手动清除**
   - 打开浏览器开发者工具（F12）
   - 进入 Application/应用程序 标签
   - 找到 Local Storage 和 Cookies
   - 删除以下项目：
     - `accessToken`
     - `user`
     - `refreshToken` (cookie)

3. **使用隐私模式**
   - 使用浏览器的隐私/无痕模式访问网站

### 问题：登录后仍然无法访问内容

**可能原因**：
1. Token 已过期
2. 服务器时间与客户端时间不同步
3. 数据库连接问题

**解决方案**：
1. 退出登录后重新登录
2. 检查服务器日志
3. 确认数据库连接正常

## 常见的访问流程

### 新用户首次访问
1. 访问网站首页 → 自动重定向到 `/welcome`
2. 点击"立即登录"或"注册账号"
3. 完成注册/登录
4. 自动跳转到首页开始学习

### 已注册用户访问
1. 访问任何页面 → 自动重定向到登录页
2. 输入用户名和密码
3. 登录成功后返回原始请求的页面

### 测试账号
- 管理员：admin / admin123456
- 教师：teacher / teacher123456
- 学生：student / student123456

## 开发环境设置

如果在本地开发环境遇到问题：

1. **确保环境变量正确设置**
   ```bash
   DATABASE_URL=your-database-url
   JWT_SECRET=your-jwt-secret
   NEXTAUTH_SECRET=your-nextauth-secret
   ```

2. **初始化数据库**
   ```bash
   npm run db:init
   ```

3. **清除构建缓存**
   ```bash
   rm -rf .next
   npm run dev
   ```

## 部署环境问题

1. **Vercel 部署后无法访问**
   - 检查环境变量是否正确设置
   - 确认数据库可以从 Vercel 访问
   - 查看 Vercel 函数日志

2. **数据库连接失败**
   - 检查 DATABASE_URL 格式
   - 确认数据库白名单包含 Vercel IP
   - 对于 Neon 数据库，确保 URL 包含 `?sslmode=require`