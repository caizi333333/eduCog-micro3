'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/contexts/AuthContext';
import { useAchievements } from '@/hooks/useAchievements';
import { AchievementCardModern } from '@/components/achievements/AchievementCardModern';
import { AchievementStatsSimple } from '@/components/achievements/AchievementStatsSimple';
import { motion } from 'framer-motion';

import { 
  Loader2, 
  RefreshCcw, 
  AlertCircle, 
  Trophy, 
  Search, 
  Filter,
  TrendingUp,
  Award,
  Crown,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Link from 'next/link';

// 简化的动画变量
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      duration: 0.3,
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.3 }
  }
};

export default function AchievementsImproved() {
  const { user, loading: authLoading } = useAuth();
  const {
    loading,
    refreshing,
    userProgress,
    fetchAchievements,
    calculateStats,
    getFilteredAchievements
  } = useAchievements();
  const { toast } = useToast();
  
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [visibleAchievements, setVisibleAchievements] = useState(12);

  const stats = calculateStats();
  const allFilteredAchievements = getFilteredAchievements(selectedCategory);

  // 简化的筛选逻辑
  const filteredAchievements = useMemo(() => {
    let filtered = allFilteredAchievements;
    
    if (searchTerm) {
      filtered = filtered.filter(achievement => 
        achievement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        achievement.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedTier !== 'all') {
      filtered = filtered.filter(achievement => achievement.tier === selectedTier);
    }
    
    return filtered.slice(0, visibleAchievements);
  }, [allFilteredAchievements, searchTerm, selectedTier, visibleAchievements]);

  const loadMoreAchievements = () => {
    setVisibleAchievements(prev => prev + 12);
  };

  if (authLoading || loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">加载成就系统...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            请先登录以查看成就系统。
            <Link href="/login" className="ml-2 text-primary hover:underline">前往登录</Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <motion.div 
      className="min-h-screen bg-gradient-to-br from-background to-muted/30"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="container mx-auto px-4 py-8 space-y-8">
        
        {/* 简洁的头部 */}
        <motion.div variants={itemVariants}>
          <Card className="bg-card/95 border shadow-sm">
            <CardContent className="text-center py-12">
              <div className="inline-flex p-4 bg-primary/10 rounded-full mb-6">
                <Trophy className="h-12 w-12 text-primary" />
              </div>
              <h1 className="text-3xl font-bold mb-2">成就系统</h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                记录你的学习里程碑，见证成长轨迹
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* 简化的统计卡片 */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  成就概览
                </CardTitle>
                <p className="text-muted-foreground text-sm">你的学习成就统计</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchAchievements(true)}
                disabled={refreshing}
                className="hover:bg-muted"
              >
                <RefreshCcw className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
                {refreshing ? '刷新中' : '刷新'}
              </Button>
            </CardHeader>
            <CardContent>
              {/* 简化的统计网格 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="inline-flex p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg mb-2">
                    <Trophy className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {stats.totalCount}
                  </div>
                  <div className="text-sm text-muted-foreground">总成就</div>
                </div>

                <div className="text-center">
                  <div className="inline-flex p-3 bg-green-100 dark:bg-green-900/20 rounded-lg mb-2">
                    <Award className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {stats.unlockedCount}
                  </div>
                  <div className="text-sm text-muted-foreground">已解锁</div>
                </div>

                <div className="text-center">
                  <div className="inline-flex p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg mb-2">
                    <Zap className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {Math.round((stats.unlockedCount / Math.max(stats.totalCount, 1)) * 100)}%
                  </div>
                  <div className="text-sm text-muted-foreground">完成度</div>
                </div>

                <div className="text-center">
                  <div className="inline-flex p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg mb-2">
                    <Crown className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                    {stats.totalPoints}
                  </div>
                  <div className="text-sm text-muted-foreground">总积分</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* 简化的筛选区域 */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                筛选成就
                <Badge variant="secondary" className="ml-auto">
                  {filteredAchievements.length} 个结果
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                {/* 搜索框 */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索成就..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* 等级筛选 */}
                <div className="w-full sm:w-48">
                  <Select value={selectedTier} onValueChange={setSelectedTier}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择等级" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部等级</SelectItem>
                      <SelectItem value="bronze">铜牌</SelectItem>
                      <SelectItem value="silver">银牌</SelectItem>
                      <SelectItem value="gold">金牌</SelectItem>
                      <SelectItem value="platinum">铂金</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 分类筛选 */}
                <div className="w-full sm:w-48">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="选择分类" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部分类</SelectItem>
                      <SelectItem value="learning">学习</SelectItem>
                      <SelectItem value="practice">实践</SelectItem>
                      <SelectItem value="exploration">探索</SelectItem>
                      <SelectItem value="social">社交</SelectItem>
                      <SelectItem value="achievement">成就</SelectItem>
                      <SelectItem value="special">特殊</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* 成就网格 */}
        <motion.div variants={itemVariants} className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">成就展示</h2>
            <p className="text-muted-foreground">探索并解锁你的学习成就</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredAchievements.map((achievement) => {
              const progress = userProgress.find(p => p.achievementId === achievement.id);
              return (
                <AchievementCardModern
                  key={achievement.id}
                  achievement={achievement}
                  progress={progress?.progress || 0}
                  unlocked={progress?.unlocked || false}
                  onClick={() => {
                    toast({
                      title: achievement.title,
                      description: achievement.description,
                    });
                  }}
                />
              );
            })}
          </div>

          {/* 加载更多按钮 */}
          {allFilteredAchievements.length > visibleAchievements && (
            <div className="flex justify-center">
              <Button 
                onClick={loadMoreAchievements}
                variant="outline"
                className="hover:bg-muted"
              >
                加载更多 ({allFilteredAchievements.length - visibleAchievements} 个剩余)
              </Button>
            </div>
          )}

          {/* 空状态 */}
          {filteredAchievements.length === 0 && (
            <div className="text-center py-12">
              <div className="inline-flex p-4 bg-muted rounded-full mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">没有找到匹配的成就</h3>
              <p className="text-muted-foreground">尝试调整筛选条件或搜索关键词</p>
            </div>
          )}
        </motion.div>

        {/* 简化的提示区域 */}
        <motion.div variants={itemVariants}>
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                成就小贴士
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-start gap-3 p-4 bg-card rounded-lg">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                    <Trophy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <p className="font-medium">完成学习任务</p>
                    <p className="text-sm text-muted-foreground">完成学习模块、测验和实验来解锁成就</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-4 bg-card rounded-lg">
                  <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                    <Award className="h-4 w-4 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium">收集积分</p>
                    <p className="text-sm text-muted-foreground">积分可以在未来兑换学习资源</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-4 bg-card rounded-lg">
                  <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                    <Crown className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="font-medium">挑战高等级</p>
                    <p className="text-sm text-muted-foreground">成就分为铜、银、金、铂金四个等级</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3 p-4 bg-card rounded-lg">
                  <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                    <Zap className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div>
                    <p className="font-medium">保持连续学习</p>
                    <p className="text-sm text-muted-foreground">连续学习可以获得特殊成就</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </div>
    </motion.div>
  );
}