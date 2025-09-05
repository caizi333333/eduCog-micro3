# 故障排除指南

## 学习进度保存失败问题

### 问题描述
用户在学习过程中遇到"更新学习进度失败"错误，导致学习进度无法正常保存。

### 常见原因和解决方案

#### 1. 数据库连接问题

**症状：**
- 错误信息包含"连接"、"timeout"或"网络"关键词
- 健康检查API返回连接失败

**解决方案：**
```bash
# 检查数据库健康状态
curl http://localhost:3000/api/health/database

# 检查网络连接
ping your-database-host.com

# 验证环境变量
echo $DATABASE_URL
```

**修复步骤：**
1. 检查网络连接是否正常
2. 确认数据库服务提供商状态
3. 验证DATABASE_URL配置是否正确
4. 检查防火墙设置
5. 重启应用程序

#### 2. 外键约束违反

**症状：**
- 错误代码：P2003
- 错误信息：Foreign key constraint violated

**常见情况：**
- `LearningProgress_userId_fkey`: 用户不存在
- `LearningProgress_pathId_fkey`: 学习路径不存在

**解决方案：**
```sql
-- 检查用户是否存在
SELECT id, username FROM "User" WHERE id = 'your-user-id';

-- 检查学习路径是否存在
SELECT id, name FROM "LearningPath" WHERE id = 'your-path-id';
```

**修复步骤：**
1. 确保用户已正确登录
2. 验证JWT token有效性
3. 检查学习路径是否存在
4. 如果路径不存在，API会自动创建

#### 3. 认证问题

**症状：**
- HTTP 401 Unauthorized
- 错误信息："未登录"或"无效的令牌"

**解决方案：**
```bash
# 检查token格式
echo "Bearer your-jwt-token" | base64 -d

# 验证token有效性
node -e "const jwt = require('jsonwebtoken'); console.log(jwt.verify('your-token', 'your-secret'));"
```

**修复步骤：**
1. 重新登录获取新token
2. 检查JWT_SECRET配置
3. 确认token未过期
4. 验证Authorization header格式

### 诊断工具

#### 1. 数据库健康检查
```bash
# 检查数据库连接状态
curl http://localhost:3000/api/health/database
```

#### 2. 手动测试API
```bash
# 测试学习进度API
curl -X POST http://localhost:3000/api/learning-progress \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "pathId": "test-path",
    "moduleId": "test-module",
    "chapterId": "test-chapter",
    "progress": 50,
    "timeSpent": 1000,
    "action": "TRACK_PROGRESS"
  }'
```

#### 3. 生成测试token
```javascript
const jwt = require('jsonwebtoken');
const secret = process.env.JWT_SECRET;
const token = jwt.sign(
  { userId: 'your-user-id', username: 'your-username' },
  secret,
  { expiresIn: '1h' }
);
console.log('Test token:', token);
```

### 预防措施

#### 1. 改进错误处理
- 实现了更详细的错误分类
- 提供用户友好的错误信息
- 自动重试机制

#### 2. 数据验证
- 验证用户存在性
- 自动创建缺失的学习路径
- 外键约束检查

#### 3. 监控和日志
- 数据库健康检查端点
- 详细的错误日志
- 性能监控

### 联系支持

如果以上解决方案都无法解决问题，请提供以下信息：

1. 完整的错误信息
2. 数据库健康检查结果
3. 用户ID和相关的学习路径ID
4. 错误发生的时间戳
5. 浏览器控制台日志

### 相关文件

- API路由: `src/app/api/learning-progress/route.ts`
- Hook: `src/hooks/useTrackProgress.ts`
- 健康检查: `src/lib/db-health-check.ts`
- 数据库配置: `src/lib/prisma.ts`