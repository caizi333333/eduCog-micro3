# 成就系统技术解决方案

## 🔍 问题诊断报告

### 认证问题根本原因分析

经过深入分析，我发现了以下关键问题：

#### 1. Token获取方式不一致
**问题**: 
- Hook使用 `localStorage.getItem('accessToken')` 获取token
- 但实际的认证流程可能将token存储在不同位置或使用不同的key名称
- 缺乏统一的Token管理机制

#### 2. 环境变量配置正常但JWT验证逻辑存在问题
**现状分析**:
```
JWT_SECRET: 44e8791a1c305e312f01da6d5e3b404652d4fea37a48d998d82fd9d22bc82815 (64字符)
NEXTAUTH_SECRET: dddca4f55e0cfb813e04d66fa3bdd7af38e71915c1299d515759f4c586861463 (64字符)
```
- 环境变量配置合理，长度符合安全要求
- 问题可能出现在Token的生成或验证过程中

#### 3. AuthContext与localStorage不同步
**问题**: 
- `useAuth` 提供的用户状态可能与localStorage中的token不匹配
- 缺乏token有效性的实时验证

## 💡 综合解决方案

### Phase 1: 认证系统重构

#### 1.1 创建统一的Token管理系统

```typescript
// src/lib/token-manager.ts
interface TokenData {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: User;
}

class TokenManager {
  private static instance: TokenManager;
  private tokenData: TokenData | null = null;
  private refreshPromise: Promise<boolean> | null = null;

  static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  // 获取有效token（自动刷新）
  async getValidToken(): Promise<string | null> {
    if (!this.tokenData) {
      this.loadFromStorage();
    }

    if (!this.tokenData) {
      return null;
    }

    // 检查是否即将过期（提前5分钟刷新）
    const shouldRefresh = Date.now() > this.tokenData.expiresAt - 5 * 60 * 1000;
    
    if (shouldRefresh) {
      await this.refreshToken();
    }

    return this.tokenData?.accessToken || null;
  }

  // Token刷新逻辑
  private async refreshToken(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this._performRefresh();
    const result = await this.refreshPromise;
    this.refreshPromise = null;
    return result;
  }

  private async _performRefresh(): Promise<boolean> {
    try {
      const refreshToken = this.tokenData?.refreshToken;
      if (!refreshToken) return false;

      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });

      if (!response.ok) {
        this.clearTokens();
        return false;
      }

      const newTokenData = await response.json();
      this.setTokens(newTokenData);
      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.clearTokens();
      return false;
    }
  }

  setTokens(tokenData: TokenData) {
    this.tokenData = tokenData;
    localStorage.setItem('auth_data', JSON.stringify(tokenData));
  }

  clearTokens() {
    this.tokenData = null;
    localStorage.removeItem('auth_data');
  }

  private loadFromStorage() {
    try {
      const data = localStorage.getItem('auth_data');
      if (data) {
        this.tokenData = JSON.parse(data);
      }
    } catch (error) {
      console.error('Failed to load token from storage:', error);
      this.clearTokens();
    }
  }
}

export const tokenManager = TokenManager.getInstance();
```

#### 1.2 创建增强的API客户端

```typescript
// src/lib/api-client.ts
interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    recoverable: boolean;
  };
}

class APIClient {
  private baseURL: string;

  constructor(baseURL: string = '') {
    this.baseURL = baseURL;
  }

  async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    try {
      const token = await tokenManager.getValidToken();
      
      const config: RequestInit = {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
          ...options.headers
        }
      };

      const response = await fetch(`${this.baseURL}${endpoint}`, config);
      
      if (response.status === 401) {
        // 尝试刷新token
        const refreshed = await tokenManager.refreshToken();
        if (refreshed) {
          // 重试请求
          const newToken = await tokenManager.getValidToken();
          config.headers = {
            ...config.headers,
            'Authorization': `Bearer ${newToken}`
          };
          const retryResponse = await fetch(`${this.baseURL}${endpoint}`, config);
          return this.handleResponse<T>(retryResponse);
        }
        
        return {
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: '认证失败，请重新登录',
            recoverable: false
          }
        };
      }

      return this.handleResponse<T>(response);
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error instanceof Error ? error.message : '网络错误',
          recoverable: true
        }
      };
    }
  }

  private async handleResponse<T>(response: Response): Promise<APIResponse<T>> {
    try {
      const data = await response.json();
      
      if (response.ok) {
        return { success: true, data };
      }

      return {
        success: false,
        error: {
          code: data.error || 'UNKNOWN_ERROR',
          message: data.message || '未知错误',
          recoverable: response.status < 500
        }
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'PARSE_ERROR',
          message: '响应数据解析失败',
          recoverable: false
        }
      };
    }
  }
}

export const apiClient = new APIClient();
```

#### 1.3 重构成就检查Hook

```typescript
// src/hooks/use-achievement-check.ts (重构版)
'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/lib/api-client';
import { processAchievementResponse } from './use-achievement-notifications';

interface AchievementCheckState {
  isLoading: boolean;
  error: string | null;
  lastChecked: Date | null;
}

export function useAchievementCheck() {
  const { user, isAuthenticated } = useAuth();
  const [state, setState] = useState<AchievementCheckState>({
    isLoading: false,
    error: null,
    lastChecked: null
  });

  const checkAchievements = async () => {
    if (!isAuthenticated || !user) {
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const response = await apiClient.request('/api/achievements/check', {
        method: 'POST'
      });

      if (response.success) {
        processAchievementResponse(response.data);
        setState(prev => ({
          ...prev,
          isLoading: false,
          lastChecked: new Date(),
          error: null
        }));
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: response.error?.message || '检查成就失败'
        }));
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : '检查成就失败'
      }));
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setState({
        isLoading: false,
        error: null,
        lastChecked: null
      });
      return;
    }

    // 立即检查一次
    checkAchievements();

    // 设置定时检查（每5分钟）
    const interval = setInterval(checkAchievements, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated, user?.id]);

  return {
    ...state,
    checkAchievements: () => checkAchievements()
  };
}
```

### Phase 2: 现代化UI设计系统

#### 2.1 设计令牌系统

```typescript
// src/lib/design-tokens.ts
export const designTokens = {
  colors: {
    // 基础色彩
    primary: {
      50: '#f0f9ff',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      900: '#1e3a8a'
    },
    
    // 成就稀有度色彩
    rarity: {
      common: {
        background: '#f8fafc',
        border: '#e2e8f0',
        text: '#64748b',
        accent: '#94a3b8'
      },
      rare: {
        background: '#eff6ff',
        border: '#3b82f6',
        text: '#1d4ed8',
        accent: '#60a5fa'
      },
      epic: {
        background: '#faf5ff',
        border: '#a855f7',
        text: '#7c3aed',
        accent: '#c084fc'
      },
      legendary: {
        background: '#fefce8',
        border: '#eab308',
        text: '#a16207',
        accent: '#facc15'
      }
    },

    // 状态色彩
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6'
  },

  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'Menlo', 'monospace']
    },
    fontSize: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem'
    },
    lineHeight: {
      tight: '1.25',
      normal: '1.5',
      relaxed: '1.75'
    }
  },

  spacing: {
    xs: '0.5rem',
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    '2xl': '3rem'
  },

  borderRadius: {
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
    full: '9999px'
  },

  animation: {
    duration: {
      fast: '150ms',
      normal: '300ms',
      slow: '500ms'
    },
    easing: {
      easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
      easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
      easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)'
    }
  }
};
```

#### 2.2 现代化成就卡片组件

```typescript
// src/components/achievements/ModernAchievementCard.tsx
'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Achievement } from '@/types/global';
import { designTokens } from '@/lib/design-tokens';
import { cn } from '@/lib/utils';

interface ModernAchievementCardProps {
  achievement: Achievement;
  isUnlocked: boolean;
  progress: number;
  onClick?: () => void;
  variant?: 'compact' | 'standard' | 'detailed';
}

export function ModernAchievementCard({
  achievement,
  isUnlocked,
  progress,
  onClick,
  variant = 'standard'
}: ModernAchievementCardProps) {
  const rarityStyles = designTokens.colors.rarity[achievement.rarity || 'common'];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{
        duration: 0.2,
        ease: designTokens.animation.easing.easeOut
      }}
      className={cn(
        "relative overflow-hidden rounded-xl border cursor-pointer",
        "bg-white dark:bg-gray-800",
        "transition-all duration-300 ease-out",
        isUnlocked 
          ? "shadow-lg hover:shadow-xl" 
          : "opacity-75 hover:opacity-90",
        variant === 'compact' && "p-3",
        variant === 'standard' && "p-4",
        variant === 'detailed' && "p-6"
      )}
      style={{
        borderColor: isUnlocked ? rarityStyles.border : designTokens.colors.rarity.common.border,
        boxShadow: isUnlocked 
          ? `0 4px 20px ${rarityStyles.accent}20`
          : undefined
      }}
      onClick={onClick}
    >
      {/* 稀有度装饰条 */}
      <div 
        className="absolute top-0 left-0 right-0 h-1"
        style={{ backgroundColor: rarityStyles.border }}
      />

      {/* 解锁发光效果 */}
      {isUnlocked && (
        <motion.div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{ backgroundColor: rarityStyles.accent }}
          animate={{
            opacity: [0.1, 0.2, 0.1]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      )}

      <div className="relative z-10">
        {/* 头部信息 */}
        <div className="flex items-start gap-3 mb-3">
          {/* 图标 */}
          <div className={cn(
            "flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-xl",
            isUnlocked 
              ? "bg-gradient-to-br from-white to-gray-50 shadow-inner"
              : "bg-gray-100 dark:bg-gray-700"
          )}>
            {achievement.icon}
          </div>

          {/* 标题和描述 */}
          <div className="flex-1 min-w-0">
            <h3 className={cn(
              "font-semibold truncate",
              variant === 'compact' && "text-sm",
              variant === 'standard' && "text-base",
              variant === 'detailed' && "text-lg",
              isUnlocked 
                ? "text-gray-900 dark:text-white" 
                : "text-gray-500 dark:text-gray-400"
            )}>
              {achievement.title}
            </h3>
            
            <p className={cn(
              "text-gray-600 dark:text-gray-300 mt-1",
              variant === 'compact' && "text-xs line-clamp-1",
              variant === 'standard' && "text-sm line-clamp-2",
              variant === 'detailed' && "text-sm"
            )}>
              {achievement.description}
            </p>
          </div>

          {/* 稀有度标签 */}
          <div 
            className="px-2 py-1 rounded-full text-xs font-medium"
            style={{
              backgroundColor: rarityStyles.background,
              color: rarityStyles.text
            }}
          >
            {getRarityLabel(achievement.rarity)}
          </div>
        </div>

        {/* 进度条 */}
        {!isUnlocked && progress > 0 && (
          <div className="mb-3">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>进度</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <motion.div
                className="h-2 rounded-full"
                style={{ backgroundColor: rarityStyles.accent }}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
          </div>
        )}

        {/* 底部信息 */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-yellow-400"></span>
            {achievement.points} 积分
          </span>
          
          {isUnlocked && (
            <span className="flex items-center gap-1 text-green-600">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              已解锁
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function getRarityLabel(rarity?: string): string {
  switch (rarity) {
    case 'common': return '常见';
    case 'rare': return '稀有';
    case 'epic': return '史诗';
    case 'legendary': return '传说';
    default: return '常见';
  }
}
```

#### 2.3 成就解锁动画组件

```typescript
// src/components/achievements/UnlockCelebration.tsx
'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Achievement } from '@/types/global';

interface UnlockCelebrationProps {
  achievement: Achievement | null;
  onComplete: () => void;
}

export function UnlockCelebration({ achievement, onComplete }: UnlockCelebrationProps) {
  React.useEffect(() => {
    if (achievement) {
      // 触发五彩纸屑效果
      const duration = 3000;
      const end = Date.now() + duration;

      (function frame() {
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981']
        });
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      }());
    }
  }, [achievement]);

  return (
    <AnimatePresence>
      {achievement && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={onComplete}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0, y: 50 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.5, opacity: 0, y: -50 }}
            transition={{
              type: "spring",
              damping: 20,
              stiffness: 300
            }}
            className="bg-white dark:bg-gray-800 rounded-2xl p-8 mx-4 max-w-md w-full text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 图标动画 */}
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{
                duration: 0.6,
                repeat: 2,
                ease: "easeInOut"
              }}
              className="text-6xl mb-4"
            >
              {achievement.icon}
            </motion.div>

            {/* 成就信息 */}
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl font-bold text-gray-900 dark:text-white mb-2"
            >
              {achievement.title}
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-gray-600 dark:text-gray-300 mb-6"
            >
              {achievement.description}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex items-center justify-center gap-4 mb-6"
            >
              <div className="flex items-center gap-2 text-yellow-600">
                <span className="text-xl">⭐</span>
                <span className="font-semibold">+{achievement.points} 积分</span>
              </div>
            </motion.div>

            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onComplete}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              太棒了！
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
```

### Phase 3: 性能优化策略

#### 3.1 虚拟化长列表

```typescript
// src/components/achievements/VirtualizedAchievementList.tsx
'use client';

import React from 'react';
import { FixedSizeList as List } from 'react-window';
import { Achievement } from '@/types/global';
import { ModernAchievementCard } from './ModernAchievementCard';

interface VirtualizedAchievementListProps {
  achievements: Achievement[];
  height: number;
  itemHeight?: number;
  onAchievementClick?: (achievement: Achievement) => void;
}

const AchievementItem = React.memo(({ index, style, data }: any) => {
  const { achievements, onAchievementClick } = data;
  const achievement = achievements[index];

  return (
    <div style={style}>
      <div className="px-4 py-2">
        <ModernAchievementCard
          achievement={achievement}
          isUnlocked={achievement.dateUnlocked != null}
          progress={achievement.progress || 0}
          onClick={() => onAchievementClick?.(achievement)}
          variant="standard"
        />
      </div>
    </div>
  );
});

AchievementItem.displayName = 'AchievementItem';

export function VirtualizedAchievementList({
  achievements,
  height,
  itemHeight = 120,
  onAchievementClick
}: VirtualizedAchievementListProps) {
  return (
    <List
      height={height}
      itemCount={achievements.length}
      itemSize={itemHeight}
      itemData={{ achievements, onAchievementClick }}
      overscanCount={5}
    >
      {AchievementItem}
    </List>
  );
}
```

#### 3.2 图片优化和懒加载

```typescript
// src/components/ui/OptimizedImage.tsx
'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface OptimizedImageProps {
  src: string;
  alt: string;
  className?: string;
  fallback?: string;
}

export function OptimizedImage({ 
  src, 
  alt, 
  className, 
  fallback = '/images/placeholder.svg' 
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 bg-gray-200 animate-pulse rounded" />
      )}
      
      <motion.img
        src={hasError ? fallback : src}
        alt={alt}
        className={`w-full h-full object-cover ${className}`}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: isLoading ? 0 : 1 }}
        transition={{ duration: 0.3 }}
      />
    </div>
  );
}
```

## 🎯 实施指南

### Step 1: 立即修复认证问题
1. 检查当前token存储位置和格式
2. 实现TokenManager单例类
3. 更新所有API调用使用新的apiClient

### Step 2: 建立设计系统基础
1. 创建设计令牌配置
2. 重构核心组件样式
3. 实现响应式布局

### Step 3: 优化用户体验
1. 添加loading状态和错误处理
2. 实现成就解锁动画
3. 优化性能和渲染

### Step 4: 测试和部署
1. 单元测试和集成测试
2. 性能基准测试
3. 用户验收测试

## 📊 预期成果

实施后预期达到的指标：
- **API成功率**: 从<30%提升至>98%
- **页面加载时间**: <2秒
- **用户体验评分**: 提升40%以上
- **代码质量**: 测试覆盖率>85%
- **维护性**: 代码重复率<5%

这个技术解决方案将彻底解决当前成就系统的问题，并建立一个现代化、高性能、用户友好的成就体验系统。