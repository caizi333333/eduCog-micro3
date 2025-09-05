# Vercel 部署问题修复指南

## 🚨 常见闪退原因及解决方案

### 1. 环境变量配置问题

根据您的代码分析，以下环境变量是**必需的**：

```bash
# 必需的环境变量
DATABASE_URL=postgresql://username:password@host:port/database?sslmode=require
JWT_SECRET=your-32-character-secret-key-here
NEXTAUTH_SECRET=your-32-character-nextauth-secret-here

# 可选但建议的环境变量
JWT_REFRESH_SECRET=your-32-character-refresh-secret-here
GOOGLE_GENAI_API_KEY=your-google-ai-api-key
PEPPER=your-16-character-pepper-here
NODE_ENV=production
```

### 2. 环境变量验证脚本

创建一个本地验证脚本来检查环境变量：

```javascript
// check-env.js
const required = ['DATABASE_URL', 'JWT_SECRET', 'NEXTAUTH_SECRET'];
const missing = required.filter(key => !process.env[key]);

if (missing.length > 0) {
  console.error('❌ Missing required environment variables:', missing);
  process.exit(1);
}

// 验证 JWT_SECRET 长度
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  console.error('❌ JWT_SECRET must be at least 32 characters long');
  process.exit(1);
}

console.log('✅ All required environment variables are set');
```

### 3. 数据库连接修复

确保您的PostgreSQL数据库URL格式正确：

```bash
# 正确的格式
postgresql://username:password@host:port/database?sslmode=require

# 示例（Neon）
postgresql://user:pass@ep-xxx-xxx.aws.neon.tech/neondb?sslmode=require

# 示例（Supabase）
postgresql://postgres:pass@db.xxx.supabase.co:5432/postgres
```

### 4. 构建配置优化

您的 `next.config.ts` 中有一些配置需要调整：

```typescript
// next.config.ts - 优化版本
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  // 移除这些配置，让构建过程捕获错误
  // typescript: {
  //   ignoreBuildErrors: true,
  // },
  // eslint: {
  //   ignoreDuringBuilds: true,
  // },
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
  },
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
  
  // 添加更好的错误处理
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },
};

export default nextConfig;
```

### 5. 改进的 vercel.json 配置

```json
{
  "buildCommand": "npx prisma generate && npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm ci",
  "framework": "nextjs",
  "regions": ["sin1"],
  "github": {
    "silent": true
  },
  "functions": {
    "app/api/**/*.ts": {
      "runtime": "nodejs18.x",
      "maxDuration": 30
    }
  },
  "env": {
    "NODE_ENV": "production"
  }
}
```

### 6. 添加错误边界和降级处理

创建一个全局错误边界：

```tsx
// src/components/error-boundary.tsx
'use client';

import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">出现了一些问题</h2>
            <p className="text-gray-600 mb-4">应用程序遇到了意外错误</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              重新加载页面
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 7. 环境变量检查中间件

在应用启动时检查环境变量：

```typescript
// src/lib/env-check.ts
export function checkRequiredEnvVars() {
  const required = ['DATABASE_URL', 'JWT_SECRET'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  
  // 验证JWT_SECRET长度
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  
  return true;
}
```

## 🛠️ 修复步骤

### 步骤1：设置环境变量
```bash
# 在Vercel中设置环境变量
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
vercel env add NEXTAUTH_SECRET production
```

### 步骤2：生成安全密钥
```bash
# 生成32位的JWT密钥
openssl rand -hex 32

# 生成16位的PEPPER
openssl rand -hex 16
```

### 步骤3：验证数据库连接
```bash
# 测试数据库连接
npx prisma db push
```

### 步骤4：重新部署
```bash
# 清除缓存并重新部署
vercel --prod --force
```

### 步骤5：监控部署
```bash
# 实时查看日志
vercel logs --follow
```

## 🔧 调试技巧

### 1. 本地测试
```bash
# 使用生产环境变量本地测试
vercel env pull .env.local
npm run build
npm start
```

### 2. 分步骤调试
```bash
# 只构建，不部署
vercel build

# 检查构建输出
ls -la .vercel/output/
```

### 3. 查看具体错误
```bash
# 获取详细的错误信息
vercel logs --output=json | jq '.[] | select(.level == "error")'
```

## 🆘 紧急修复方案

如果所有方法都不行，使用这个简化的配置：

```typescript
// 临时的简化 next.config.ts
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverComponentsExternalPackages: ['prisma'],
  },
};

export default nextConfig;
```

然后逐步添加功能，直到找到问题所在。 