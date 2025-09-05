import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Lock, Trophy, Crown, Award, Star } from 'lucide-react';
import { Achievement } from '@/lib/achievements-v2';

interface AchievementCardModernProps {
  achievement: Achievement;
  unlocked: boolean;
  progress?: number;
  onClick?: () => void;
  isHidden?: boolean;
}

const tierStyles = {
  bronze: {
    bgColor: 'bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/50 dark:to-orange-950/50',
    borderColor: 'border-amber-200 dark:border-amber-800',
    textColor: 'text-amber-700 dark:text-amber-300',
    iconColor: 'text-amber-600 dark:text-amber-400'
  },
  silver: {
    bgColor: 'bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/50 dark:to-slate-950/50',
    borderColor: 'border-gray-200 dark:border-gray-800',
    textColor: 'text-gray-700 dark:text-gray-300',
    iconColor: 'text-gray-600 dark:text-gray-400'
  },
  gold: {
    bgColor: 'bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/50 dark:to-amber-950/50',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
    textColor: 'text-yellow-700 dark:text-yellow-300',
    iconColor: 'text-yellow-600 dark:text-yellow-400'
  },
  platinum: {
    bgColor: 'bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/50 dark:to-indigo-950/50',
    borderColor: 'border-purple-200 dark:border-purple-800',
    textColor: 'text-purple-700 dark:text-purple-300',
    iconColor: 'text-purple-600 dark:text-purple-400'
  }
};

const rarityColors = {
  common: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  uncommon: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  rare: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  epic: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  legendary: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
};

const rarityLabels = {
  common: '普通',
  uncommon: '不常见',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说'
};

export function AchievementCardModern({
  achievement,
  unlocked,
  progress = 0,
  onClick,
  isHidden = false
}: AchievementCardModernProps) {
  const tierStyle = tierStyles[achievement.tier || 'bronze'];
  const rarityColor = rarityColors[achievement.rarity || 'common'];
  const rarityLabel = rarityLabels[achievement.rarity || 'common'];

  const cardVariants = {
    initial: { scale: 1 },
    hover: { 
      scale: 1.02,
      transition: { duration: 0.2, ease: "easeOut" }
    },
    tap: { 
      scale: 0.98,
      transition: { duration: 0.1 }
    }
  };

  return (
    <motion.div
      variants={cardVariants}
      initial="initial"
      whileHover="hover"
      whileTap="tap"
      onClick={onClick}
      className="cursor-pointer"
    >
      <Card className={cn(
        "relative overflow-hidden h-full transition-all duration-200",
        "hover:shadow-lg group",
        tierStyle.borderColor,
        unlocked ? tierStyle.bgColor : 'bg-muted/50',
        !unlocked && 'opacity-75'
      )}>
        <CardContent className="p-6">
          {/* 头部区域 */}
          <div className="flex items-start justify-between mb-4">
            {/* 图标 */}
            <div className={cn(
              "w-12 h-12 rounded-lg flex items-center justify-center transition-all duration-200",
              unlocked 
                ? `${tierStyle.bgColor} ${tierStyle.borderColor} border-2` 
                : 'bg-muted border-2 border-muted-foreground/20'
            )}>
              {isHidden ? (
                <span className="text-lg opacity-60">❓</span>
              ) : unlocked ? (
                <span className="text-lg">{achievement.icon}</span>
              ) : (
                <Lock className="w-5 h-5 text-muted-foreground" />
              )}
            </div>

            {/* 等级徽章 */}
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs font-medium capitalize",
                tierStyle.textColor,
                tierStyle.borderColor
              )}
            >
              {achievement.tier}
            </Badge>
          </div>

          {/* 标题和描述 */}
          <div className="mb-4">
            <h3 className={cn(
              "font-semibold text-lg mb-2 line-clamp-2",
              isHidden ? 'text-muted-foreground' : 'text-foreground'
            )}>
              {isHidden ? '???' : achievement.title}
              {unlocked && achievement.tier === 'platinum' && (
                <Crown className="inline ml-2 h-4 w-4 text-purple-500" />
              )}
              {unlocked && achievement.tier === 'gold' && (
                <Star className="inline ml-2 h-4 w-4 text-yellow-500" />
              )}
            </h3>
            
            <p className="text-sm text-muted-foreground line-clamp-3">
              {isHidden ? '完成特定条件解锁' : achievement.description}
            </p>
          </div>

          {/* 进度条 */}
          {!unlocked && !isHidden && progress > 0 && (
            <div className="mb-4">
              <div className="flex justify-between text-xs text-muted-foreground mb-2">
                <span>进度</span>
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}

          {/* 底部信息 */}
          <div className="flex items-center justify-between pt-4 border-t border-border/50">
            <div className="flex items-center gap-2">
              {/* 积分 */}
              <div className="flex items-center gap-1">
                <Trophy className="h-3 w-3 text-primary" />
                <span className="text-xs font-medium text-primary">
                  {achievement.points}
                </span>
              </div>
              
              {/* 稀有度 */}
              {!isHidden && (
                <span className={cn(
                  'text-xs px-2 py-0.5 rounded-full',
                  rarityColor
                )}>
                  {rarityLabel}
                </span>
              )}
            </div>
            
            {/* 解锁状态 */}
            {unlocked && (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                  已解锁
                </span>
              </div>
            )}
          </div>
        </CardContent>

        {/* 微妙的悬停效果 */}
        {unlocked && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
        )}
      </Card>
    </motion.div>
  );
}