'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/contexts/AuthContext';
import { useAchievements } from '@/hooks/useAchievements';
import { AchievementCardModern } from '@/components/achievements/AchievementCardModern';
import { AuthFix } from '@/lib/auth-fix';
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
  Zap,
  Settings,
  LogIn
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

export default function AchievementsFixed() {
  const { user, loading: authLoading } = useAuth();
  const {
    loading,
    refreshing,
    userProgress,
    error,
    fetchAchievements,
    calculateStats,
    getFilteredAchievements
  } = useAchievements();
  const { toast } = useToast();
  
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [visibleAchievements, setVisibleAchievements] = useState(12);
  const [authDiagnosed, setAuthDiagnosed] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<any>(null);

  // 进行认证诊断
  useEffect(() => {
    const performDiagnosis = async () => {
      if (!authDiagnosed && !authLoading) {
        const result = await AuthFix.diagnoseAuthIssue();
        setDiagnosisResult(result);
        setAuthDiagnosed(true);
        
        console.log('[AchievementsFixed] 认证诊断结果:', result);
        
        // 如果Token无效，自动清理
        if (!result.tokenValid && AuthFix.getTokenInfo().hasToken) {
          console.log('[AchievementsFixed] 检测到无效Token，自动清理');
          AuthFix.clearAuthStorage();
          toast({
            title: '认证信息已过期',
            description: '请重新登录以继续使用',
            variant: 'destructive',
          });
        }
      }
    };

    performDiagnosis();
  }, [authLoading, authDiagnosed, toast]);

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

  // 处理强制重新认证
  const handleForceReauth = () => {
    AuthFix.forceReauth();
  };

  // 手动刷新
  const handleManualRefresh = async () => {
    try {
      await fetchAchievements(true);
      toast({
        title: '刷新成功',
        description: '成就数据已更新',
      });
    } catch (error) {
      console.error('刷新失败:', error);
      toast({
        title: '刷新失败',
        description: '请检查网络连接或重新登录',
        variant: 'destructive',
      });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">加载成就系统...</p>
            {diagnosisResult && (
              <div className="text-xs text-muted-foreground">
                诊断状态: {diagnosisResult.recommendations.join(', ')}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 显示认证错误
  if (!user || error?.includes('登录')) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              {error || '请先登录以查看成就系统'}
              {diagnosisResult && (
                <div className="text-xs mt-1 text-muted-foreground">
                  问题诊断: {diagnosisResult.recommendations.join(', ')}
                </div>
              )}
            </span>
            <div className="flex gap-2 ml-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleForceReauth}
                className="hover:bg-muted"
              >
                <Settings className="h-4 w-4 mr-1" />
                清理重置
              </Button>
              <Link href="/login">
                <Button size="sm" className="hover:bg-primary/90">
                  <LogIn className="h-4 w-4 mr-1" />
                  前往登录
                </Button>
              </Link>
            </div>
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
        
        {/* 诊断信息显示 */}
        {diagnosisResult && !diagnosisResult.tokenValid && (
          <motion.div variants={itemVariants}>
            <Alert className="border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                <div className="flex items-center justify-between">
                  <div>
                    <strong>认证状态异常:</strong> {diagnosisResult.recommendations.join(', ')}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleForceReauth}
                    className="ml-4 border-yellow-300 hover:bg-yellow-100"
                  >
                    <Settings className="h-4 w-4 mr-1" />
                    修复
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          </motion.div>
        )}
        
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
              {user && (
                <p className="text-sm text-muted-foreground mt-2">
                  欢迎回来, {user.name || user.username}
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* 增强的统计卡片 */}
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
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleManualRefresh}
                  disabled={refreshing}
                  className="hover:bg-muted"
                >
                  <RefreshCcw className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
                  {refreshing ? '刷新中' : '刷新'}
                </Button>
                {diagnosisResult && !diagnosisResult.tokenValid && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleForceReauth}
                    className="hover:bg-muted text-yellow-600"
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    修复认证
                  </Button>
                )}
              </div>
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

          {error && !error.includes('登录') && (
            <Alert className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>{error}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleManualRefresh}
                  className="ml-4"
                >
                  重试
                </Button>
              </AlertDescription>
            </Alert>
          )}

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
          {filteredAchievements.length === 0 && !error && (
            <div className="text-center py-12">
              <div className="inline-flex p-4 bg-muted rounded-full mb-4">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">没有找到匹配的成就</h3>
              <p className="text-muted-foreground">尝试调整筛选条件或搜索关键词</p>
            </div>
          )}
        </motion.div>

      </div>
    </motion.div>
  );
}