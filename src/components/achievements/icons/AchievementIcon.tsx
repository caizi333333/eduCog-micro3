import React from 'react';
import { cn } from '@/lib/utils';
import type { Achievement } from '@/lib/achievements-v2';

// SVG图标映射
import {
  BookOpen,
  GraduationCap,
  Trophy,
  Cpu,
  Bug,
  Zap,
  Calendar,
  Flame,
  Diamond,
  Moon,
  Bird,
  Users,
  MessageCircle,
  Target,
  Clock,
  Eye,
  Key,
  Archive,
  Egg,
  Award,
  Sparkles,
  Crown,
  Shield,
  Lightbulb,
  Star
} from 'lucide-react';

// 图标配置类型
interface IconConfig {
  icon: React.ComponentType<any>;
  colors: {
    primary: string;
    secondary?: string;
    accent?: string;
  };
  gradient?: {
    from: string;
    to: string;
  };
  special?: 'glow' | 'pulse' | 'sparkle';
}

// 成就图标映射表 - 专业化设计
const ACHIEVEMENT_ICON_MAP: Record<string, IconConfig> = {
  // === 学习进度类 ===
  'first_steps': {
    icon: BookOpen,
    colors: { primary: '#22c55e', secondary: '#16a34a' },
    gradient: { from: '#22c55e', to: '#16a34a' }
  },
  'knowledge_seeker': {
    icon: BookOpen,
    colors: { primary: '#3b82f6', secondary: '#1d4ed8' },
    gradient: { from: '#3b82f6', to: '#1d4ed8' }
  },
  'scholar': {
    icon: GraduationCap,
    colors: { primary: '#8b5cf6', secondary: '#7c3aed' },
    gradient: { from: '#8b5cf6', to: '#7c3aed' },
    special: 'glow'
  },
  'master_scholar': {
    icon: Crown,
    colors: { primary: '#f59e0b', secondary: '#d97706', accent: '#fbbf24' },
    gradient: { from: '#f59e0b', to: '#d97706' },
    special: 'sparkle'
  },

  // === 实践编程类 ===
  'code_runner': {
    icon: Cpu,
    colors: { primary: '#06b6d4', secondary: '#0891b2' },
    gradient: { from: '#06b6d4', to: '#0891b2' }
  },
  'debugger': {
    icon: Bug,
    colors: { primary: '#ef4444', secondary: '#dc2626' },
    gradient: { from: '#ef4444', to: '#dc2626' },
    special: 'pulse'
  },
  'circuit_master': {
    icon: Zap,
    colors: { primary: '#eab308', secondary: '#ca8a04', accent: '#fbbf24' },
    gradient: { from: '#eab308', to: '#ca8a04' },
    special: 'glow'
  },

  // === 连续学习类 ===
  'daily_learner': {
    icon: Calendar,
    colors: { primary: '#10b981', secondary: '#059669' },
    gradient: { from: '#10b981', to: '#059669' }
  },
  'dedicated_student': {
    icon: Flame,
    colors: { primary: '#f97316', secondary: '#ea580c', accent: '#fb923c' },
    gradient: { from: '#f97316', to: '#ea580c' },
    special: 'pulse'
  },
  'learning_legend': {
    icon: Diamond,
    colors: { primary: '#a855f7', secondary: '#9333ea', accent: '#c084fc' },
    gradient: { from: '#a855f7', to: '#9333ea' },
    special: 'sparkle'
  },

  // === 时间习惯类 ===
  'night_owl': {
    icon: Moon,
    colors: { primary: '#6366f1', secondary: '#4f46e5' },
    gradient: { from: '#6366f1', to: '#4f46e5' }
  },
  'early_bird': {
    icon: Bird,
    colors: { primary: '#f59e0b', secondary: '#d97706' },
    gradient: { from: '#f59e0b', to: '#d97706' }
  },

  // === 社交互动类 ===
  'helpful_peer': {
    icon: Users,
    colors: { primary: '#14b8a6', secondary: '#0f766e' },
    gradient: { from: '#14b8a6', to: '#0f766e' }
  },
  'discussion_leader': {
    icon: MessageCircle,
    colors: { primary: '#8b5cf6', secondary: '#7c3aed' },
    gradient: { from: '#8b5cf6', to: '#7c3aed' },
    special: 'glow'
  },

  // === 测验成就类 ===
  'perfect_score': {
    icon: Target,
    colors: { primary: '#dc2626', secondary: '#b91c1c', accent: '#fca5a5' },
    gradient: { from: '#dc2626', to: '#b91c1c' },
    special: 'sparkle'
  },
  'speed_learner': {
    icon: Clock,
    colors: { primary: '#0891b2', secondary: '#0e7490', accent: '#67e8f9' },
    gradient: { from: '#0891b2', to: '#0e7490' },
    special: 'pulse'
  },

  // === 隐藏成就类 ===
  'easter_egg': {
    icon: Egg,
    colors: { primary: '#f97316', secondary: '#ea580c', accent: '#fdba74' },
    gradient: { from: '#f97316', to: '#ea580c' },
    special: 'sparkle'
  },
  'bug_reporter': {
    icon: Shield,
    colors: { primary: '#15803d', secondary: '#166534' },
    gradient: { from: '#15803d', to: '#166534' },
    special: 'glow'
  },
  'all_nighter': {
    icon: Moon,
    colors: { primary: '#7c3aed', secondary: '#6d28d9', accent: '#c4b5fd' },
    gradient: { from: '#7c3aed', to: '#6d28d9' },
    special: 'pulse'
  },
  'secret_path': {
    icon: Key,
    colors: { primary: '#c026d3', secondary: '#a21caf', accent: '#f0abfc' },
    gradient: { from: '#c026d3', to: '#a21caf' },
    special: 'sparkle'
  },
  'code_archaeologist': {
    icon: Archive,
    colors: { primary: '#a16207', secondary: '#92400e' },
    gradient: { from: '#a16207', to: '#92400e' },
    special: 'glow'
  }
};

// 默认图标配置
const DEFAULT_ICON_CONFIG: IconConfig = {
  icon: Star,
  colors: { primary: '#6b7280', secondary: '#4b5563' },
  gradient: { from: '#6b7280', to: '#4b5563' }
};

interface AchievementIconProps {
  achievement: Achievement;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  unlocked?: boolean;
  className?: string;
  animated?: boolean;
}

export function AchievementIcon({ 
  achievement, 
  size = 'md', 
  unlocked = true, 
  className,
  animated = true 
}: AchievementIconProps) {
  const iconConfig = ACHIEVEMENT_ICON_MAP[achievement.id] || DEFAULT_ICON_CONFIG;
  const IconComponent = iconConfig.icon;

  // 尺寸配置
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  // 容器尺寸配置
  const containerSizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };

  // 特效类名
  const getSpecialEffectClasses = () => {
    if (!animated || !unlocked || !iconConfig.special) return '';
    
    switch (iconConfig.special) {
      case 'glow':
        return 'drop-shadow-lg animate-pulse';
      case 'pulse':
        return 'animate-pulse';
      case 'sparkle':
        return 'animate-bounce';
      default:
        return '';
    }
  };

  // 生成渐变ID
  const gradientId = `gradient-${achievement.id}-${size}`;

  return (
    <div 
      className={cn(
        'relative rounded-full flex items-center justify-center',
        'transition-all duration-300 ease-out',
        containerSizeClasses[size],
        unlocked ? 'bg-white shadow-md' : 'bg-gray-100 dark:bg-gray-800',
        getSpecialEffectClasses(),
        className
      )}
    >
      {/* SVG渐变定义 */}
      <svg className="absolute inset-0" width="0" height="0">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop 
              offset="0%" 
              stopColor={unlocked ? iconConfig.colors.primary : '#9ca3af'} 
            />
            <stop 
              offset="100%" 
              stopColor={unlocked ? (iconConfig.colors.secondary || iconConfig.colors.primary) : '#6b7280'} 
            />
          </linearGradient>
        </defs>
      </svg>

      {/* 主图标 */}
      <IconComponent 
        className={cn(
          sizeClasses[size],
          'transition-colors duration-300',
          unlocked ? '' : 'opacity-50'
        )}
        style={{ 
          fill: `url(#${gradientId})`,
          color: `url(#${gradientId})`
        }}
      />

      {/* 特殊效果装饰 */}
      {unlocked && iconConfig.special === 'sparkle' && animated && (
        <div className="absolute -top-1 -right-1">
          <Sparkles 
            className="w-3 h-3 text-yellow-400 animate-pulse" 
            fill="currentColor"
          />
        </div>
      )}

      {/* 稀有度边框效果 */}
      {unlocked && achievement.rarity && ['epic', 'legendary'].includes(achievement.rarity) && (
        <div 
          className={cn(
            'absolute inset-0 rounded-full border-2',
            achievement.rarity === 'legendary' 
              ? 'border-yellow-400 shadow-yellow-400/50' 
              : 'border-purple-400 shadow-purple-400/50',
            animated && 'animate-pulse'
          )}
        />
      )}

      {/* 解锁状态指示器 */}
      {!unlocked && (
        <div className="absolute inset-0 rounded-full bg-black/20 flex items-center justify-center">
          <div className="w-3 h-3 bg-gray-400 rounded-full" />
        </div>
      )}
    </div>
  );
}

// 导出图标配置供其他组件使用
export { ACHIEVEMENT_ICON_MAP, type IconConfig };