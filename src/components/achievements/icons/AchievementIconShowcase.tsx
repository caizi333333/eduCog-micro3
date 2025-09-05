import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AchievementIcon } from './AchievementIcon';
import { ACHIEVEMENTS_V2, type Achievement } from '@/lib/achievements-v2';
import { cn } from '@/lib/utils';

interface IconShowcaseProps {
  className?: string;
}

export function AchievementIconShowcase({ className }: IconShowcaseProps) {
  const [selectedSize, setSelectedSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('lg');
  const [showUnlocked, setShowUnlocked] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // 按类别分组成就
  const achievementsByCategory = ACHIEVEMENTS_V2.reduce((acc, achievement) => {
    const category = achievement.category;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(achievement);
    return acc;
  }, {} as Record<string, Achievement[]>);

  const categories = ['all', ...Object.keys(achievementsByCategory)];

  const filteredAchievements = selectedCategory === 'all' 
    ? ACHIEVEMENTS_V2 
    : achievementsByCategory[selectedCategory] || [];

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      'all': '全部',
      'progress': '学习进度',
      'experiment': '实践编程',
      'quiz': '测验挑战',
      'social': '社交互动',
      'practice': '编程练习'
    };
    return labels[category] || category;
  };

  const getRarityColor = (rarity: string) => {
    const colors: Record<string, string> = {
      'common': 'bg-gray-100 text-gray-700',
      'uncommon': 'bg-green-100 text-green-700',
      'rare': 'bg-blue-100 text-blue-700',
      'epic': 'bg-purple-100 text-purple-700',
      'legendary': 'bg-yellow-100 text-yellow-700'
    };
    return colors[rarity] || colors.common;
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* 控制面板 */}
      <Card className="p-6">
        <h2 className="text-2xl font-bold mb-4">成就图标系统预览</h2>
        
        <div className="flex flex-wrap gap-4 mb-4">
          {/* 尺寸选择 */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">图标尺寸:</span>
            {(['sm', 'md', 'lg', 'xl'] as const).map(size => (
              <Button
                key={size}
                variant={selectedSize === size ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSize(size)}
                className="text-xs"
              >
                {size.toUpperCase()}
              </Button>
            ))}
          </div>

          {/* 状态切换 */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">状态:</span>
            <Button
              variant={showUnlocked ? 'default' : 'outline'}
              size="sm"
              onClick={() => setShowUnlocked(!showUnlocked)}
              className="text-xs"
            >
              {showUnlocked ? '已解锁' : '未解锁'}
            </Button>
          </div>
        </div>

        {/* 类别筛选 */}
        <div className="flex flex-wrap gap-2">
          {categories.map(category => (
            <Button
              key={category}
              variant={selectedCategory === category ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(category)}
              className="text-xs"
            >
              {getCategoryLabel(category)}
            </Button>
          ))}
        </div>
      </Card>

      {/* 图标展示网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredAchievements.map(achievement => (
          <Card key={achievement.id} className="p-4 hover:shadow-lg transition-shadow">
            {/* 图标展示区域 */}
            <div className="flex justify-center mb-4">
              <AchievementIcon
                achievement={achievement}
                size={selectedSize}
                unlocked={showUnlocked}
                animated={true}
              />
            </div>

            {/* 成就信息 */}
            <div className="space-y-2">
              <div className="text-center">
                <h3 className="font-semibold text-sm">{achievement.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {achievement.description}
                </p>
              </div>

              {/* 标签信息 */}
              <div className="flex flex-wrap justify-center gap-1">
                <Badge 
                  variant="outline" 
                  className={cn(
                    'text-xs px-2 py-0.5',
                    getRarityColor(achievement.rarity || 'common')
                  )}
                >
                  {achievement.rarity || 'common'}
                </Badge>
                
                <Badge variant="outline" className="text-xs px-2 py-0.5 bg-gray-50">
                  {getCategoryLabel(achievement.category)}
                </Badge>

                {achievement.hidden && (
                  <Badge variant="outline" className="text-xs px-2 py-0.5 bg-purple-50 text-purple-700">
                    隐藏
                  </Badge>
                )}

                {achievement.tier && (
                  <Badge variant="outline" className="text-xs px-2 py-0.5 bg-amber-50 text-amber-700">
                    {achievement.tier}
                  </Badge>
                )}
              </div>

              {/* 积分显示 */}
              <div className="text-center">
                <span className="text-xs text-muted-foreground">
                  积分: <span className="font-semibold text-primary">{achievement.points}</span>
                </span>
              </div>

              {/* ID显示（开发用） */}
              <div className="text-center">
                <code className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {achievement.id}
                </code>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredAchievements.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">该类别下暂无成就</p>
        </Card>
      )}

      {/* 统计信息 */}
      <Card className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-primary">{ACHIEVEMENTS_V2.length}</div>
            <div className="text-sm text-muted-foreground">总成就数</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {Object.keys(achievementsByCategory).length}
            </div>
            <div className="text-sm text-muted-foreground">成就类别</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-purple-600">
              {ACHIEVEMENTS_V2.filter(a => a.hidden).length}
            </div>
            <div className="text-sm text-muted-foreground">隐藏成就</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-yellow-600">
              {ACHIEVEMENTS_V2.filter(a => a.rarity === 'legendary').length}
            </div>
            <div className="text-sm text-muted-foreground">传说成就</div>
          </div>
        </div>
      </Card>
    </div>
  );
}