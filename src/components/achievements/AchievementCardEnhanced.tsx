import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Trophy, Crown, Award, Star } from 'lucide-react';
import { Achievement } from '@/lib/achievements-v2';
import { AchievementIcon } from './icons/AchievementIcon';

interface AchievementCardEnhancedProps {
  achievement: Achievement;
  unlocked: boolean;
  progress?: number;
  onClick?: () => void;
  isHidden?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const tierStyles = {
  bronze: {
    bgColor: 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30',
    borderColor: 'border-amber-200 dark:border-amber-700',
    textColor: 'text-amber-700 dark:text-amber-300',
    shadowColor: 'shadow-amber-100 dark:shadow-amber-900/50'
  },
  silver: {
    bgColor: 'bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/30 dark:to-slate-950/30',
    borderColor: 'border-gray-200 dark:border-gray-700',
    textColor: 'text-gray-700 dark:text-gray-300',
    shadowColor: 'shadow-gray-100 dark:shadow-gray-900/50'
  },
  gold: {
    bgColor: 'bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/30 dark:to-amber-950/30',
    borderColor: 'border-yellow-200 dark:border-yellow-700',
    textColor: 'text-yellow-700 dark:text-yellow-300',
    shadowColor: 'shadow-yellow-100 dark:shadow-yellow-900/50'
  },
  platinum: {
    bgColor: 'bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30',
    borderColor: 'border-purple-200 dark:border-purple-700',
    textColor: 'text-purple-700 dark:text-purple-300',
    shadowColor: 'shadow-purple-100 dark:shadow-purple-900/50'
  }
};

const rarityStyles = {
  common: {
    bgColor: 'bg-gray-50 dark:bg-gray-800/50',
    textColor: 'text-gray-700 dark:text-gray-300',
    borderColor: 'border-gray-200 dark:border-gray-700'
  },
  uncommon: {
    bgColor: 'bg-green-50 dark:bg-green-900/20',
    textColor: 'text-green-700 dark:text-green-300',
    borderColor: 'border-green-200 dark:border-green-700'
  },
  rare: {
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    textColor: 'text-blue-700 dark:text-blue-300',
    borderColor: 'border-blue-200 dark:border-blue-700'
  },
  epic: {
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    textColor: 'text-purple-700 dark:text-purple-300',
    borderColor: 'border-purple-200 dark:border-purple-700',
    glowColor: 'shadow-purple-200/50 dark:shadow-purple-400/30'
  },
  legendary: {
    bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
    textColor: 'text-yellow-700 dark:text-yellow-300',
    borderColor: 'border-yellow-200 dark:border-yellow-700',
    glowColor: 'shadow-yellow-200/50 dark:shadow-yellow-400/30'
  }
};

const rarityLabels = {
  common: '普通',
  uncommon: '不常见',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说'
};

const sizeClasses = {
  sm: {
    card: 'p-4',
    icon: 'md',
    title: 'text-base',
    description: 'text-xs',
    badge: 'text-xs px-2 py-0.5'
  },
  md: {
    card: 'p-6',
    icon: 'lg',
    title: 'text-lg',
    description: 'text-sm',
    badge: 'text-xs px-2 py-1'
  },
  lg: {
    card: 'p-8',
    icon: 'xl',
    title: 'text-xl',
    description: 'text-base',
    badge: 'text-sm px-3 py-1'
  }
} as const;

export function AchievementCardEnhanced({
  achievement,
  unlocked,
  progress = 0,
  onClick,
  isHidden = false,
  className,
  size = 'md'
}: AchievementCardEnhancedProps) {
  const [isHovered, setIsHovered] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  
  const tierStyle = tierStyles[achievement.tier || 'bronze'];
  const rarityStyle = rarityStyles[achievement.rarity || 'common'];
  const rarityLabel = rarityLabels[achievement.rarity || 'common'];
  const sizeClass = sizeClasses[size];

  const cardVariants = {
    initial: { 
      scale: 1, 
      y: 0,
      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
    },
    hover: prefersReducedMotion ? {} : { 
      scale: 1.02, 
      y: -4,
      boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)'
    },
    tap: prefersReducedMotion ? {} : { 
      scale: 0.98,
      y: -2 
    }
  };

  const getTierIcon = () => {
    switch (achievement.tier) {
      case 'platinum':
        return <Crown className="h-4 w-4 text-purple-500" />;
      case 'gold':
        return <Award className="h-4 w-4 text-yellow-500" />;
      case 'silver':
        return <Trophy className="h-4 w-4 text-gray-500" />;
      default:
        return <Star className="h-4 w-4 text-amber-500" />;
    }
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      whileHover="hover"
      whileTap="tap"
      className={cn(
        'relative overflow-hidden cursor-pointer group select-none',
        className
      )}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Card 
        className={cn(
          'relative border-2 transition-all duration-300 ease-out h-full',
          'bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800',
          unlocked ? tierStyle.borderColor : 'border-gray-200 dark:border-gray-700',
          !unlocked && 'opacity-60 saturate-50',
          'glowColor' in rarityStyle && rarityStyle.glowColor && unlocked && 'shadow-lg',
          tierStyle.shadowColor
        )}
      >
        {/* 稀有度背景效果 */}
        {unlocked && achievement.rarity && ['epic', 'legendary'].includes(achievement.rarity) && (
          <div 
            className={cn(
              'absolute inset-0 opacity-5 group-hover:opacity-10 transition-opacity duration-300',
              rarityStyle.bgColor
            )}
          />
        )}

        {/* 悬停光效 */}
        {unlocked && !prefersReducedMotion && (
          <div
            className={cn(
              "absolute inset-0 opacity-0 group-hover:opacity-10 transition-all duration-500",
              "bg-gradient-to-r from-transparent via-white/30 to-transparent dark:via-white/20",
              "transform -skew-x-12 translate-x-full group-hover:translate-x-0"
            )}
          />
        )}

        <div className={cn('relative z-10 h-full flex flex-col', sizeClass.card)}>
          {/* 顶部区域：图标和等级 */}
          <div className="flex items-start justify-between mb-4">
            <div className="relative">
              {/* 主要成就图标 */}
              <AchievementIcon
                achievement={achievement}
                size={sizeClass.icon as any}
                unlocked={!isHidden && unlocked}
                animated={!prefersReducedMotion}
                className={cn(
                  'transition-transform duration-300',
                  isHovered && unlocked && 'scale-110'
                )}
              />
              
              {/* 等级装饰图标 */}
              {unlocked && achievement.tier && (
                <div className="absolute -top-1 -right-1 bg-white dark:bg-gray-900 rounded-full p-1 shadow-sm border">
                  {getTierIcon()}
                </div>
              )}
            </div>

            {/* 等级徽章 */}
            <Badge
              variant="outline"
              className={cn(
                'font-medium uppercase tracking-wider border-2',
                'backdrop-blur-sm transition-colors duration-300',
                unlocked ? tierStyle.textColor : 'text-gray-500',
                unlocked ? tierStyle.borderColor : 'border-gray-300',
                unlocked ? tierStyle.bgColor : 'bg-gray-100 dark:bg-gray-800',
                sizeClass.badge
              )}
            >
              {achievement.tier || 'bronze'}
            </Badge>
          </div>

          {/* 中间区域：标题和描述 */}
          <div className="flex-1 mb-4">
            <h3 
              className={cn(
                'font-bold mb-2 transition-colors duration-200 leading-tight',
                sizeClass.title,
                isHidden ? 'text-muted-foreground' : (
                  unlocked ? tierStyle.textColor : 'text-gray-500 dark:text-gray-400'
                ),
                unlocked && 'group-hover:text-primary'
              )}
            >
              {isHidden ? '???' : achievement.title}
              {unlocked && achievement.rarity === 'legendary' && (
                <span className="ml-2">👑</span>
              )}
            </h3>
            
            <p 
              className={cn(
                'leading-relaxed transition-colors duration-200 line-clamp-3',
                sizeClass.description,
                isHidden 
                  ? 'text-muted-foreground' 
                  : 'text-muted-foreground group-hover:text-foreground/90'
              )}
            >
              {isHidden ? '完成特定条件解锁' : achievement.description}
            </p>
            
            {/* 进度条 */}
            {!unlocked && !isHidden && progress > 0 && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                  <span className="font-medium">进度</span>
                  <span className="font-bold text-primary">
                    {Math.round(progress)}%
                  </span>
                </div>
                <Progress 
                  value={progress} 
                  className={cn(
                    'h-2 transition-all duration-300',
                    'group-hover:h-3'
                  )}
                />
              </div>
            )}
          </div>
          
          {/* 底部区域：信息标签 */}
          <div className="flex items-center justify-between pt-4 border-t border-border/50">
            <div className="flex items-center gap-2 flex-wrap">
              {/* 积分徽章 */}
              <Badge 
                variant="secondary"
                className={cn(
                  'bg-primary/10 text-primary border-primary/20',
                  'font-bold transition-all duration-200',
                  'group-hover:bg-primary/20',
                  sizeClass.badge
                )}
              >
                <Trophy className="h-3 w-3 mr-1" />
                {achievement.points}
              </Badge>
              
              {/* 稀有度徽章 */}
              {!isHidden && (
                <Badge
                  variant="outline"
                  className={cn(
                    'font-medium border-2 transition-all duration-200',
                    rarityStyle.bgColor,
                    rarityStyle.textColor,
                    rarityStyle.borderColor,
                    sizeClass.badge
                  )}
                >
                  {rarityLabel}
                </Badge>
              )}

              {/* 隐藏成就标识 */}
              {achievement.hidden && unlocked && (
                <Badge
                  variant="outline"
                  className={cn(
                    'bg-purple-50 text-purple-700 border-purple-200',
                    'dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-700',
                    sizeClass.badge
                  )}
                >
                  隐藏
                </Badge>
              )}
            </div>
            
            {/* 解锁状态指示器 */}
            {unlocked && (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-xs font-medium text-green-700 dark:text-green-300">
                  已解锁
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
}