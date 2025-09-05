'use client';

import { AchievementsPageEnhanced } from '@/components/achievements/AchievementsPageEnhanced';
import { ACHIEVEMENTS_V2 } from '@/lib/achievements-v2';

// 模拟用户进度数据
const mockUserProgress = ACHIEVEMENTS_V2.map((achievement, index) => ({
  achievementId: achievement.id,
  progress: index < 10 ? 100 : Math.random() * 100,
  unlocked: index < 10, // 前10个成就已解锁
  unlockedAt: index < 10 ? new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) : undefined
}));

export default function AchievementsEnhancedTestPage() {
  const handleAchievementClick = (achievement: any) => {
    console.log('Achievement clicked:', achievement);
    // 这里可以添加成就详情弹窗逻辑
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            成就系统美化测试
          </h1>
          <p className="text-muted-foreground">
            展示新的SVG图标系统和增强的UI设计
          </p>
        </div>

        <AchievementsPageEnhanced
          userProgress={mockUserProgress}
          onAchievementClick={handleAchievementClick}
        />
      </div>
    </div>
  );
}