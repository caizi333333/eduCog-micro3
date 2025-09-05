import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Trophy, Award, Crown, Star } from 'lucide-react';

interface AchievementStatsProps {
  stats: {
    unlockedCount: number;
    totalCount: number;
    totalPoints: number;
    byTier: {
      bronze: number;
      silver: number;
      gold: number;
      platinum: number;
    };
    completionPercentage: number;
  };
}

const tierConfig = {
  bronze: {
    icon: Trophy,
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-100 dark:bg-amber-900/20',
    name: '铜牌'
  },
  silver: {
    icon: Award,
    color: 'text-gray-600 dark:text-gray-400',
    bgColor: 'bg-gray-100 dark:bg-gray-900/20',
    name: '银牌'
  },
  gold: {
    icon: Star,
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/20',
    name: '金牌'
  },
  platinum: {
    icon: Crown,
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-100 dark:bg-purple-900/20',
    name: '铂金'
  }
};

export function AchievementStatsSimple({ stats }: AchievementStatsProps) {
  const maxTierCount = Math.max(...Object.values(stats.byTier));

  return (
    <div className="space-y-6">
      {/* 进度概览 */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">整体进度</h3>
            <span className="text-2xl font-bold text-primary">
              {stats.completionPercentage}%
            </span>
          </div>
          <Progress value={stats.completionPercentage} className="h-3" />
          <div className="flex justify-between text-sm text-muted-foreground mt-2">
            <span>{stats.unlockedCount} 已解锁</span>
            <span>共 {stats.totalCount} 个成就</span>
          </div>
        </CardContent>
      </Card>

      {/* 等级分布 */}
      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4">等级分布</h3>
          <div className="space-y-4">
            {Object.entries(tierConfig).map(([tier, config]) => {
              const count = stats.byTier[tier as keyof typeof stats.byTier];
              const percentage = maxTierCount > 0 ? (count / maxTierCount) * 100 : 0;
              const IconComponent = config.icon;

              return (
                <div key={tier} className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${config.bgColor}`}>
                    <IconComponent className={`h-4 w-4 ${config.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{config.name}</span>
                      <span className="text-sm text-muted-foreground">{count}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="h-2 rounded-full bg-primary/60 transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 积分统计 */}
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Trophy className="h-8 w-8 text-primary mx-auto mb-2" />
            <div className="text-2xl font-bold text-primary mb-1">
              {stats.totalPoints}
            </div>
            <div className="text-sm text-muted-foreground">
              累计积分
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}