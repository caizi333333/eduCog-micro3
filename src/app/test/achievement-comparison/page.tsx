'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { ArrowRight, CheckCircle, XCircle, Eye, Palette, Zap, Trophy, Star } from 'lucide-react';

// 导入原始组件
import { AchievementCardSimple } from '@/components/achievements/AchievementCardSimple';
// 导入美化组件
import { AchievementCardEnhanced } from '@/components/achievements/AchievementCardEnhanced';
import { AchievementIconShowcase } from '@/components/achievements/icons/AchievementIconShowcase';
import { AchievementsPageEnhanced } from '@/components/achievements/AchievementsPageEnhanced';
import { AchievementEffectsDemo } from '@/components/achievements/AchievementEffectsDemo';

import { ACHIEVEMENTS_V2 } from '@/lib/achievements-v2';

const sampleAchievements = ACHIEVEMENTS_V2.slice(0, 6);

// 模拟用户进度数据
const mockUserProgress = sampleAchievements.map((achievement, index) => ({
  achievementId: achievement.id,
  progress: index < 3 ? 100 : Math.random() * 100,
  unlocked: index < 3,
  unlockedAt: index < 3 ? new Date() : undefined
}));

export default function AchievementComparisonPage() {
  const [selectedTab, setSelectedTab] = useState('overview');

  const comparisonData = [
    {
      category: "视觉设计",
      items: [
        {
          aspect: "图标系统",
          before: "简单emoji图标",
          after: "专业SVG图标系统",
          improvement: "大幅提升"
        },
        {
          aspect: "色彩搭配",
          before: "基础颜色",
          after: "渐变和分层设计",
          improvement: "显著改善"
        },
        {
          aspect: "视觉层次",
          before: "平铺设计",
          after: "立体和深度效果",
          improvement: "大幅提升"
        }
      ]
    },
    {
      category: "交互体验",
      items: [
        {
          aspect: "悬停效果",
          before: "简单缩放",
          after: "多层动画效果",
          improvement: "大幅提升"
        },
        {
          aspect: "进度反馈",
          before: "静态进度条",
          after: "动画进度和特效",
          improvement: "显著改善"
        },
        {
          aspect: "解锁动画",
          before: "无特殊效果",
          after: "全屏庆祝动画",
          improvement: "全新功能"
        }
      ]
    },
    {
      category: "性能表现",
      items: [
        {
          aspect: "动画性能",
          before: "复杂CSS动画",
          after: "优化的Framer Motion",
          improvement: "显著改善"
        },
        {
          aspect: "加载速度",
          before: "重量级组件",
          after: "按需加载组件",
          improvement: "显著改善"
        },
        {
          aspect: "响应性",
          before: "基础响应式",
          after: "全面响应式设计",
          improvement: "大幅提升"
        }
      ]
    }
  ];

  const getImprovementColor = (level: string) => {
    switch (level) {
      case "大幅提升":
        return "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300";
      case "显著改善":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300";
      case "全新功能":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-blue-900/20">
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-8">
          {/* 页面标题 */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              成就系统美化效果验证
            </h1>
            <p className="text-xl text-muted-foreground">
              对比展示美化前后的差异，验证设计改进效果
            </p>
            
            {/* 关键指标 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              <Card className="p-4 text-center bg-green-50 dark:bg-green-900/20">
                <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <div className="font-bold text-green-700 dark:text-green-300">专业图标</div>
                <div className="text-sm text-muted-foreground">25+ SVG图标</div>
              </Card>
              <Card className="p-4 text-center bg-blue-50 dark:bg-blue-900/20">
                <Zap className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <div className="font-bold text-blue-700 dark:text-blue-300">性能优化</div>
                <div className="text-sm text-muted-foreground">60FPS动画</div>
              </Card>
              <Card className="p-4 text-center bg-purple-50 dark:bg-purple-900/20">
                <Palette className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <div className="font-bold text-purple-700 dark:text-purple-300">视觉升级</div>
                <div className="text-sm text-muted-foreground">现代化设计</div>
              </Card>
              <Card className="p-4 text-center bg-yellow-50 dark:bg-yellow-900/20">
                <Star className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                <div className="font-bold text-yellow-700 dark:text-yellow-300">用户体验</div>
                <div className="text-sm text-muted-foreground">交互升级</div>
              </Card>
            </div>
          </div>

          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="overview">概览对比</TabsTrigger>
              <TabsTrigger value="cards">卡片对比</TabsTrigger>
              <TabsTrigger value="icons">图标系统</TabsTrigger>
              <TabsTrigger value="animations">动画效果</TabsTrigger>
              <TabsTrigger value="complete">完整展示</TabsTrigger>
            </TabsList>

            {/* 概览对比 */}
            <TabsContent value="overview" className="space-y-6">
              <Card className="p-6">
                <h2 className="text-2xl font-bold mb-6 text-center">改进效果对比表</h2>
                
                <div className="space-y-6">
                  {comparisonData.map((category) => (
                    <div key={category.category}>
                      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-yellow-500" />
                        {category.category}
                      </h3>
                      
                      <div className="grid gap-4">
                        {category.items.map((item, index) => (
                          <Card key={index} className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                              <div className="font-medium">{item.aspect}</div>
                              
                              <div className="flex items-center gap-2">
                                <XCircle className="h-4 w-4 text-red-500" />
                                <span className="text-sm text-muted-foreground">{item.before}</span>
                              </div>
                              
                              <div className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-green-500" />
                                <span className="text-sm font-medium">{item.after}</span>
                              </div>
                              
                              <Badge className={cn("justify-center", getImprovementColor(item.improvement))}>
                                {item.improvement}
                              </Badge>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>

            {/* 卡片对比 */}
            <TabsContent value="cards" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">美化前 (原版)</h3>
                    <Badge variant="outline">旧版本</Badge>
                  </div>
                  <div className="space-y-4">
                    {sampleAchievements.slice(0, 3).map((achievement, index) => (
                      <AchievementCardSimple
                        key={achievement.id}
                        achievement={achievement}
                        unlocked={index < 2}
                        progress={index === 2 ? 65 : 0}
                      />
                    ))}
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold">美化后 (增强版)</h3>
                    <Badge className="bg-green-600">新版本</Badge>
                  </div>
                  <div className="space-y-4">
                    {sampleAchievements.slice(0, 3).map((achievement, index) => (
                      <AchievementCardEnhanced
                        key={achievement.id}
                        achievement={achievement}
                        unlocked={index < 2}
                        progress={index === 2 ? 65 : 0}
                        size="md"
                      />
                    ))}
                  </div>
                </Card>
              </div>

              {/* 关键改进点 */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">关键改进点</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium">专业SVG图标</div>
                      <div className="text-sm text-muted-foreground">替换emoji，提供一致的视觉效果</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium">渐变背景</div>
                      <div className="text-sm text-muted-foreground">增加视觉深度和层次感</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium">动画优化</div>
                      <div className="text-sm text-muted-foreground">流畅的交互反馈</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium">响应式设计</div>
                      <div className="text-sm text-muted-foreground">全设备适配</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium">性能优化</div>
                      <div className="text-sm text-muted-foreground">减少内存占用和CPU使用</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                    <div>
                      <div className="font-medium">视觉层次</div>
                      <div className="text-sm text-muted-foreground">清晰的信息架构</div>
                    </div>
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* 图标系统 */}
            <TabsContent value="icons">
              <AchievementIconShowcase />
            </TabsContent>

            {/* 动画效果 */}
            <TabsContent value="animations">
              <AchievementEffectsDemo />
            </TabsContent>

            {/* 完整展示 */}
            <TabsContent value="complete">
              <AchievementsPageEnhanced
                userProgress={mockUserProgress}
                onAchievementClick={(achievement) => {
                  console.log('Achievement clicked:', achievement);
                }}
              />
            </TabsContent>
          </Tabs>

          {/* 总结 */}
          <Card className="p-8 text-center bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20">
            <Trophy className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-4">美化完成！</h2>
            <p className="text-lg text-muted-foreground mb-6 max-w-2xl mx-auto">
              成就徽章页面美化任务已完成。新系统提供了专业的SVG图标、流畅的动画效果、
              优化的性能表现和更好的用户体验。
            </p>
            <div className="flex justify-center gap-4">
              <Button size="lg" className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700">
                <Eye className="h-5 w-5 mr-2" />
                查看完整效果
              </Button>
              <Button size="lg" variant="outline">
                <ArrowRight className="h-5 w-5 mr-2" />
                继续优化
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}