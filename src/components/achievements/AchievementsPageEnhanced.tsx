'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Search, Filter, Trophy, Star, Crown, Award, Grid3X3, Grid2X2, List, Eye, EyeOff } from 'lucide-react';
import { ACHIEVEMENTS_V2, type Achievement } from '@/lib/achievements-v2';
import { AchievementCardEnhanced } from './AchievementCardEnhanced';

interface AchievementProgress {
  achievementId: string;
  progress: number;
  unlocked: boolean;
  unlockedAt?: Date;
}

interface AchievementsPageEnhancedProps {
  userProgress?: AchievementProgress[];
  onAchievementClick?: (achievement: Achievement) => void;
  className?: string;
}

export function AchievementsPageEnhanced({ 
  userProgress = [], 
  onAchievementClick,
  className 
}: AchievementsPageEnhancedProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRarity, setSelectedRarity] = useState<string>('all');
  const [selectedTier, setSelectedTier] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid-lg' | 'grid-md' | 'grid-sm' | 'list'>('grid-lg');
  const [showHidden, setShowHidden] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'points' | 'rarity' | 'unlocked'>('name');

  // 计算统计信息
  const stats = useMemo(() => {
    const total = ACHIEVEMENTS_V2.length;
    const unlocked = userProgress.filter(p => p.unlocked).length;
    const hidden = ACHIEVEMENTS_V2.filter(a => a.hidden).length;
    const totalPoints = userProgress
      .filter(p => p.unlocked)
      .reduce((sum, p) => {
        const achievement = ACHIEVEMENTS_V2.find(a => a.id === p.achievementId);
        return sum + (achievement?.points || 0);
      }, 0);

    return { total, unlocked, hidden, totalPoints };
  }, [userProgress]);

  // 筛选和排序成就
  const filteredAchievements = useMemo(() => {
    let filtered = ACHIEVEMENTS_V2.filter(achievement => {
      // 搜索过滤
      if (searchTerm && !achievement.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
          !achievement.description.toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }

      // 类别过滤
      if (selectedCategory !== 'all' && achievement.category !== selectedCategory) {
        return false;
      }

      // 稀有度过滤
      if (selectedRarity !== 'all' && achievement.rarity !== selectedRarity) {
        return false;
      }

      // 等级过滤
      if (selectedTier !== 'all' && achievement.tier !== selectedTier) {
        return false;
      }

      // 隐藏成就过滤
      if (achievement.hidden && !showHidden) {
        return false;
      }

      return true;
    });

    // 排序
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'points':
          return (b.points || 0) - (a.points || 0);
        case 'rarity':
          const rarityOrder = { 'common': 0, 'uncommon': 1, 'rare': 2, 'epic': 3, 'legendary': 4 };
          return (rarityOrder[b.rarity as keyof typeof rarityOrder] || 0) - 
                 (rarityOrder[a.rarity as keyof typeof rarityOrder] || 0);
        case 'unlocked':
          const aUnlocked = userProgress.find(p => p.achievementId === a.id)?.unlocked || false;
          const bUnlocked = userProgress.find(p => p.achievementId === b.id)?.unlocked || false;
          return (bUnlocked ? 1 : 0) - (aUnlocked ? 1 : 0);
        default:
          return a.title.localeCompare(b.title);
      }
    });

    return filtered;
  }, [searchTerm, selectedCategory, selectedRarity, selectedTier, showHidden, sortBy, userProgress]);

  // 按类别分组
  const categories = ['all', 'progress', 'experiment', 'quiz', 'social', 'practice'];
  const categoryLabels = {
    'all': '全部',
    'progress': '学习进度',
    'experiment': '实践编程',
    'quiz': '测验挑战',
    'social': '社交互动',
    'practice': '编程练习'
  };

  const rarities = ['all', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
  const rarityLabels = {
    'all': '全部稀有度',
    'common': '普通',
    'uncommon': '不常见',
    'rare': '稀有',
    'epic': '史诗',
    'legendary': '传说'
  };

  const tiers = ['all', 'bronze', 'silver', 'gold', 'platinum'];
  const tierLabels = {
    'all': '全部等级',
    'bronze': '青铜',
    'silver': '白银',
    'gold': '黄金',
    'platinum': '铂金'
  };

  const getGridClasses = () => {
    switch (viewMode) {
      case 'grid-lg':
        return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
      case 'grid-md':
        return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4';
      case 'grid-sm':
        return 'grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3';
      case 'list':
        return 'grid-cols-1 gap-2';
      default:
        return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';
    }
  };

  const getCardSize = (): 'sm' | 'md' | 'lg' => {
    switch (viewMode) {
      case 'grid-lg':
        return 'lg';
      case 'grid-md':
        return 'md';
      case 'grid-sm':
      case 'list':
        return 'sm';
      default:
        return 'md';
    }
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* 统计面板 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 text-center bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {stats.unlocked}/{stats.total}
          </div>
          <div className="text-sm text-muted-foreground">已解锁成就</div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${(stats.unlocked / stats.total) * 100}%` }}
            />
          </div>
        </Card>

        <Card className="p-4 text-center bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-yellow-950/30 dark:to-amber-950/30">
          <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
            {stats.totalPoints}
          </div>
          <div className="text-sm text-muted-foreground">总积分</div>
          <Trophy className="h-4 w-4 mx-auto mt-2 text-yellow-500" />
        </Card>

        <Card className="p-4 text-center bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
          <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
            {stats.hidden}
          </div>
          <div className="text-sm text-muted-foreground">隐藏成就</div>
          <Eye className="h-4 w-4 mx-auto mt-2 text-purple-500" />
        </Card>

        <Card className="p-4 text-center bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {Math.round((stats.unlocked / stats.total) * 100)}%
          </div>
          <div className="text-sm text-muted-foreground">完成度</div>
          <Star className="h-4 w-4 mx-auto mt-2 text-green-500" />
        </Card>
      </div>

      {/* 控制面板 */}
      <Card className="p-6">
        <div className="space-y-4">
          {/* 搜索和视图控制 */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索成就..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant={showHidden ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowHidden(!showHidden)}
              >
                {showHidden ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
                隐藏成就
              </Button>

              <div className="flex rounded-lg border p-1">
                {[
                  { key: 'grid-lg', icon: Grid2X2 },
                  { key: 'grid-md', icon: Grid3X3 },
                  { key: 'grid-sm', icon: Grid3X3 },
                  { key: 'list', icon: List }
                ].map(({ key, icon: Icon }) => (
                  <Button
                    key={key}
                    variant={viewMode === key ? 'default' : 'ghost'}
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setViewMode(key as typeof viewMode)}
                  >
                    <Icon className="h-4 w-4" />
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* 过滤器 */}
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {categoryLabels[category as keyof typeof categoryLabels]}
                </option>
              ))}
            </select>

            <select
              value={selectedRarity}
              onChange={(e) => setSelectedRarity(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {rarities.map(rarity => (
                <option key={rarity} value={rarity}>
                  {rarityLabels[rarity as keyof typeof rarityLabels]}
                </option>
              ))}
            </select>

            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {tiers.map(tier => (
                <option key={tier} value={tier}>
                  {tierLabels[tier as keyof typeof tierLabels]}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="name">按名称排序</option>
              <option value="points">按积分排序</option>
              <option value="rarity">按稀有度排序</option>
              <option value="unlocked">按解锁状态排序</option>
            </select>
          </div>
        </div>
      </Card>

      {/* 成就网格 */}
      <div className={cn('grid', getGridClasses())}>
        <AnimatePresence>
          {filteredAchievements.map((achievement, index) => {
            const progress = userProgress.find(p => p.achievementId === achievement.id);
            const unlocked = progress?.unlocked || false;
            const progressValue = progress?.progress || 0;

            return (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ 
                  duration: 0.3, 
                  delay: Math.min(index * 0.05, 0.3) 
                }}
              >
                <AchievementCardEnhanced
                  achievement={achievement}
                  unlocked={unlocked}
                  progress={progressValue}
                  size={getCardSize()}
                  onClick={() => onAchievementClick?.(achievement)}
                  isHidden={achievement.hidden && !unlocked && !showHidden}
                  className="h-full"
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* 空状态 */}
      {filteredAchievements.length === 0 && (
        <Card className="p-12 text-center">
          <div className="text-muted-foreground">
            <Filter className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">未找到匹配的成就</p>
            <p className="text-sm">试试调整搜索条件或过滤器</p>
          </div>
        </Card>
      )}

      {/* 结果计数 */}
      <div className="text-center text-sm text-muted-foreground">
        显示 {filteredAchievements.length} 个成就，共 {ACHIEVEMENTS_V2.length} 个
      </div>
    </div>
  );
}