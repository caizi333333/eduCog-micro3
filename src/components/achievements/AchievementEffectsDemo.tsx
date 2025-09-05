'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Play, RotateCcw, Sparkles, Zap, Trophy, Target, Star } from 'lucide-react';
import { ACHIEVEMENTS_V2 } from '@/lib/achievements-v2';
import { AchievementUnlockEffect } from './effects/AchievementUnlockEffect';
import { 
  AnimatedProgress, 
  FloatingNumber, 
  PulseEffect, 
  ShakeEffect, 
  GlowEffect,
  ProgressIndicator
} from './effects/ProgressAnimations';
import { AchievementCardEnhanced } from './AchievementCardEnhanced';

export function AchievementEffectsDemo() {
  // 状态管理
  const [unlockEffect, setUnlockEffect] = useState<{
    achievement: typeof ACHIEVEMENTS_V2[0] | null;
    isOpen: boolean;
  }>({ achievement: null, isOpen: false });

  const [progressValue, setProgressValue] = useState(45);
  const [showFloatingNumber, setShowFloatingNumber] = useState(false);
  const [floatingValue, setFloatingValue] = useState(0);
  const [pulseActive, setPulseActive] = useState(false);
  const [shakeActive, setShakeActive] = useState(false);
  const [glowActive, setGlowActive] = useState(false);

  // 示例成就数据
  const sampleAchievements = ACHIEVEMENTS_V2.slice(0, 6);

  const handleShowUnlockEffect = (achievement: typeof ACHIEVEMENTS_V2[0]) => {
    setUnlockEffect({ achievement, isOpen: true });
  };

  const handleFloatingNumber = (value: number) => {
    setFloatingValue(value);
    setShowFloatingNumber(true);
    setTimeout(() => setShowFloatingNumber(false), 2000);
  };

  const resetAnimations = () => {
    setProgressValue(45);
    setPulseActive(false);
    setShakeActive(false);
    setGlowActive(false);
    setShowFloatingNumber(false);
  };

  return (
    <div className="space-y-6">
      {/* 标题区域 */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          成就系统动画效果演示
        </h1>
        <p className="text-muted-foreground">
          展示优化后的交互动画和视觉效果
        </p>
      </div>

      <Tabs defaultValue="unlock" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="unlock">解锁效果</TabsTrigger>
          <TabsTrigger value="progress">进度动画</TabsTrigger>
          <TabsTrigger value="floating">浮动数字</TabsTrigger>
          <TabsTrigger value="effects">特殊效果</TabsTrigger>
          <TabsTrigger value="cards">卡片展示</TabsTrigger>
        </TabsList>

        {/* 解锁效果演示 */}
        <TabsContent value="unlock" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-500" />
              成就解锁效果演示
            </h3>
            <p className="text-muted-foreground mb-6">
              点击下方成就卡片体验解锁动画效果，包括粒子效果、光环和渐变背景。
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sampleAchievements.map((achievement) => (
                <Card
                  key={achievement.id}
                  className="p-4 cursor-pointer hover:shadow-lg transition-all duration-200"
                  onClick={() => handleShowUnlockEffect(achievement)}
                >
                  <div className="text-center space-y-3">
                    <div className="text-2xl">{achievement.icon}</div>
                    <div>
                      <h4 className="font-semibold text-sm">{achievement.title}</h4>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {achievement.description}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      +{achievement.points} 积分
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          </Card>

          {/* 解锁效果弹窗 */}
          <AchievementUnlockEffect
            achievement={unlockEffect.achievement}
            isOpen={unlockEffect.isOpen}
            onClose={() => setUnlockEffect({ achievement: null, isOpen: false })}
            onShare={(achievement) => {
              console.log('分享成就:', achievement);
              alert(`分享成就: ${achievement.title}`);
            }}
          />
        </TabsContent>

        {/* 进度动画演示 */}
        <TabsContent value="progress" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-500" />
              进度条动画演示
            </h3>
            
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <Button 
                  onClick={() => setProgressValue(Math.min(progressValue + 15, 100))}
                  className="bg-green-600 hover:bg-green-700"
                >
                  增加进度 (+15%)
                </Button>
                <Button 
                  onClick={() => setProgressValue(Math.max(progressValue - 10, 0))}
                  variant="outline"
                >
                  减少进度 (-10%)
                </Button>
                <Button 
                  onClick={() => setProgressValue(100)}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  完成 (100%)
                </Button>
                <Button 
                  onClick={() => setProgressValue(0)}
                  variant="ghost"
                >
                  重置
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">不同颜色的进度条</h4>
                  <AnimatedProgress value={progressValue} color="blue" />
                  <AnimatedProgress value={progressValue} color="green" />
                  <AnimatedProgress value={progressValue} color="red" />
                  <AnimatedProgress value={progressValue} color="yellow" />
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">不同尺寸的进度条</h4>
                  <AnimatedProgress value={progressValue} size="sm" color="blue" />
                  <AnimatedProgress value={progressValue} size="md" color="green" />
                  <AnimatedProgress value={progressValue} size="lg" color="red" />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">综合进度指示器</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ProgressIndicator
                    label="学习时间"
                    value={progressValue}
                    icon={<Target className="h-4 w-4" />}
                    color="blue"
                  />
                  <ProgressIndicator
                    label="练习次数"
                    value={progressValue}
                    max={50}
                    icon={<Zap className="h-4 w-4" />}
                    color="green"
                  />
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* 浮动数字演示 */}
        <TabsContent value="floating" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-500" />
              浮动数字效果演示
            </h3>
            
            <div className="space-y-6">
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => handleFloatingNumber(10)}>
                  +10 积分
                </Button>
                <Button onClick={() => handleFloatingNumber(25)} variant="outline">
                  +25 积分
                </Button>
                <Button onClick={() => handleFloatingNumber(50)} className="bg-purple-600 hover:bg-purple-700">
                  +50 积分
                </Button>
                <Button onClick={() => handleFloatingNumber(100)} className="bg-yellow-600 hover:bg-yellow-700">
                  +100 积分
                </Button>
              </div>

              <div className="relative h-32 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg flex items-center justify-center">
                <div className="text-muted-foreground">点击上方按钮查看浮动数字效果</div>
                <FloatingNumber
                  value={floatingValue}
                  isVisible={showFloatingNumber}
                  color="green"
                  size="lg"
                  icon={<Trophy className="h-4 w-4" />}
                />
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* 特殊效果演示 */}
        <TabsContent value="effects" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Star className="h-5 w-5 text-purple-500" />
              特殊效果演示
            </h3>
            
            <div className="space-y-6">
              <div className="flex flex-wrap gap-3">
                <Button 
                  onClick={() => setPulseActive(!pulseActive)}
                  variant={pulseActive ? "default" : "outline"}
                >
                  脉冲效果
                </Button>
                <Button 
                  onClick={() => setShakeActive(!shakeActive)}
                  variant={shakeActive ? "default" : "outline"}
                >
                  震动效果
                </Button>
                <Button 
                  onClick={() => setGlowActive(!glowActive)}
                  variant={glowActive ? "default" : "outline"}
                >
                  发光效果
                </Button>
                <Button onClick={resetAnimations} variant="ghost">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  重置所有
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* 脉冲效果 */}
                <div className="relative">
                  <PulseEffect isActive={pulseActive} color="blue" size="lg" />
                  <Card className="p-6 text-center relative z-10">
                    <div className="w-16 h-16 bg-blue-500 rounded-full mx-auto mb-4"></div>
                    <h4 className="font-semibold">脉冲效果</h4>
                    <p className="text-sm text-muted-foreground">周期性扩散动画</p>
                  </Card>
                </div>

                {/* 震动效果 */}
                <ShakeEffect isShaking={shakeActive} intensity="medium">
                  <Card className="p-6 text-center">
                    <div className="w-16 h-16 bg-red-500 rounded-full mx-auto mb-4"></div>
                    <h4 className="font-semibold">震动效果</h4>
                    <p className="text-sm text-muted-foreground">错误提示动画</p>
                  </Card>
                </ShakeEffect>

                {/* 发光效果 */}
                <GlowEffect isGlowing={glowActive} color="blue" intensity="strong">
                  <Card className="p-6 text-center">
                    <div className="w-16 h-16 bg-purple-500 rounded-full mx-auto mb-4"></div>
                    <h4 className="font-semibold">发光效果</h4>
                    <p className="text-sm text-muted-foreground">重要元素高亮</p>
                  </Card>
                </GlowEffect>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* 增强卡片演示 */}
        <TabsContent value="cards" className="space-y-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">增强版成就卡片</h3>
            <p className="text-muted-foreground mb-6">
              展示不同尺寸和状态的成就卡片
            </p>
            
            <div className="space-y-8">
              <div>
                <h4 className="font-medium mb-4">不同尺寸对比</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <AchievementCardEnhanced
                    achievement={sampleAchievements[0]}
                    unlocked={true}
                    size="sm"
                  />
                  <AchievementCardEnhanced
                    achievement={sampleAchievements[1]}
                    unlocked={true}
                    size="md"
                  />
                  <AchievementCardEnhanced
                    achievement={sampleAchievements[2]}
                    unlocked={true}
                    size="lg"
                  />
                </div>
              </div>

              <div>
                <h4 className="font-medium mb-4">不同状态对比</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <AchievementCardEnhanced
                    achievement={sampleAchievements[3]}
                    unlocked={true}
                  />
                  <AchievementCardEnhanced
                    achievement={sampleAchievements[4]}
                    unlocked={false}
                    progress={65}
                  />
                  <AchievementCardEnhanced
                    achievement={sampleAchievements[5]}
                    unlocked={false}
                    isHidden={true}
                  />
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}