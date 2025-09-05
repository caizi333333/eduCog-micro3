/**
 * 智能学习进度系统V2测试组件
 * 用于验证新的学习进度管理功能
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useProgressManagerV2 } from '@/hooks/useProgressManagerV2';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  PlayCircle, 
  StopCircle, 
  Activity, 
  Clock, 
  Target, 
  TrendingUp,
  User,
  Brain,
  Lightbulb,
  CheckCircle
} from 'lucide-react';

interface ProgressSystemTestV2Props {
  userId?: string;
  chapterId?: string;
  moduleId?: string;
}

export const ProgressSystemTestV2: React.FC<ProgressSystemTestV2Props> = ({
  userId = 'test-user-123',
  chapterId = 'chapter-01',
  moduleId = 'module-basic-concepts'
}) => {
  const [testData, setTestData] = useState({
    hasStarted: false,
    actions: [] as string[],
    startTime: null as number | null
  });

  // 使用新的进度管理Hook
  const {
    isSessionActive,
    currentProgress,
    userProfile,
    detailedProgress,
    loading,
    error,
    sessionId,
    sessionStats,
    
    startSession,
    endSession,
    updateProgress,
    getDetailedProgress,
    
    trackActivity,
    trackInteraction,
    trackCodeExecution,
    trackQuizSubmission,
    trackNoteCreation,
    
    overallProgress,
    dimensionScores,
    recommendations,
    insights,
    
    profile,
    learningSpeed,
    preferredTime,
    attentionSpan
  } = useProgressManagerV2({
    userId,
    chapterId,
    moduleId,
    autoStart: false, // 手动控制会话开始
    trackInteractions: true,
    updateInterval: 10000 // 10秒更新一次
  });

  // 处理错误
  useEffect(() => {
    if (error) {
      console.error('进度系统错误:', error);
    }
  }, [error]);

  // 模拟学习活动
  const simulateActivity = async (activityType: string) => {
    const now = Date.now();
    setTestData(prev => ({
      ...prev,
      actions: [...prev.actions, `${new Date(now).toLocaleTimeString()}: ${activityType}`]
    }));

    switch (activityType) {
      case 'reading':
        trackActivity({
          type: 'reading',
          result: { completion: 90 },
          quality: 85
        });
        break;
        
      case 'coding':
        trackCodeExecution(
          'MOV A, #0FFh\nMOV P1, A', 
          { success: true, output: 'LED点亮' }, 
          1500
        );
        break;
        
      case 'quiz':
        trackQuizSubmission(
          [{ question: 1, answer: 'A' }, { question: 2, answer: 'C' }],
          85,
          120
        );
        break;
        
      case 'notes':
        trackNoteCreation(
          '8051单片机是一种8位微控制器，具有丰富的指令集和强大的I/O功能。',
          20
        );
        break;
        
      case 'interactions':
        // 模拟一系列用户交互
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            trackInteraction({
              type: 'click',
              elementId: `test-element-${i}`,
              position: { x: 100 + i * 50, y: 200 + i * 30 }
            });
          }, i * 100);
        }
        break;
    }

    // 稍后更新进度
    setTimeout(() => {
      updateProgress({
        timeSpent: 30, // 30秒学习时间
        activities: [{
          type: activityType,
          result: { completed: true },
          quality: 80 + Math.random() * 20
        }]
      });
    }, 500);
  };

  const handleStartSession = async () => {
    try {
      await startSession();
      setTestData(prev => ({
        ...prev,
        hasStarted: true,
        startTime: Date.now(),
        actions: [`${new Date().toLocaleTimeString()}: 会话开始`]
      }));
    } catch (error) {
      console.error('启动会话失败:', error);
    }
  };

  const handleEndSession = async () => {
    try {
      await endSession();
      setTestData(prev => ({
        ...prev,
        hasStarted: false,
        actions: [...prev.actions, `${new Date().toLocaleTimeString()}: 会话结束`]
      }));
    } catch (error) {
      console.error('结束会话失败:', error);
    }
  };

  const handleGetDetailedProgress = async () => {
    try {
      await getDetailedProgress({
        includeRecommendations: true,
        includeInsights: true
      });
      setTestData(prev => ({
        ...prev,
        actions: [...prev.actions, `${new Date().toLocaleTimeString()}: 获取详细进度`]
      }));
    } catch (error) {
      console.error('获取详细进度失败:', error);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">智能学习进度系统 V2 测试</h1>
        <p className="text-gray-600">验证多维度学习进度计算和行为追踪功能</p>
      </div>

      {error && (
        <Alert className="border-red-200 bg-red-50">
          <AlertDescription className="text-red-800">
            错误: {error}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">总览</TabsTrigger>
          <TabsTrigger value="controls">控制面板</TabsTrigger>
          <TabsTrigger value="progress">进度详情</TabsTrigger>
          <TabsTrigger value="profile">用户画像</TabsTrigger>
          <TabsTrigger value="insights">洞察推荐</TabsTrigger>
        </TabsList>

        {/* 总览面板 */}
        <TabsContent value="overview">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="flex items-center p-6">
                <Activity className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">会话状态</p>
                  <div className="flex items-center mt-1">
                    <Badge variant={isSessionActive ? "default" : "secondary"}>
                      {isSessionActive ? "进行中" : "未开始"}
                    </Badge>
                    {loading && <span className="ml-2 text-xs text-gray-500">处理中...</span>}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center p-6">
                <Target className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">综合进度</p>
                  <p className="text-2xl font-bold">{overallProgress.toFixed(1)}%</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center p-6">
                <Clock className="h-8 w-8 text-orange-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">活跃时间</p>
                  <p className="text-2xl font-bold">
                    {sessionStats ? Math.floor(sessionStats.activeTime / 60) : 0} 分钟
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center p-6">
                <TrendingUp className="h-8 w-8 text-purple-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">交互次数</p>
                  <p className="text-2xl font-bold">
                    {sessionStats?.totalInteractions || 0}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 进度条 */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>维度得分</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>时间管理</span>
                  <span>{dimensionScores.time.toFixed(1)}/100</span>
                </div>
                <Progress value={dimensionScores.time} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>学习互动</span>
                  <span>{dimensionScores.interaction.toFixed(1)}/100</span>
                </div>
                <Progress value={dimensionScores.interaction} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>知识掌握</span>
                  <span>{dimensionScores.mastery.toFixed(1)}/100</span>
                </div>
                <Progress value={dimensionScores.mastery} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>学习质量</span>
                  <span>{dimensionScores.quality.toFixed(1)}/100</span>
                </div>
                <Progress value={dimensionScores.quality} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 控制面板 */}
        <TabsContent value="controls">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>会话控制</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex space-x-4">
                  <Button
                    onClick={handleStartSession}
                    disabled={isSessionActive || loading}
                    className="flex-1"
                  >
                    <PlayCircle className="w-4 h-4 mr-2" />
                    开始会话
                  </Button>
                  <Button
                    onClick={handleEndSession}
                    disabled={!isSessionActive || loading}
                    variant="outline"
                    className="flex-1"
                  >
                    <StopCircle className="w-4 h-4 mr-2" />
                    结束会话
                  </Button>
                </div>

                <Button
                  onClick={handleGetDetailedProgress}
                  disabled={loading}
                  variant="secondary"
                  className="w-full"
                >
                  获取详细进度
                </Button>

                {sessionId && (
                  <p className="text-xs text-gray-500 mt-2">
                    会话ID: {sessionId}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>模拟学习活动</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  onClick={() => simulateActivity('reading')}
                  disabled={!isSessionActive}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  阅读内容
                </Button>
                <Button
                  onClick={() => simulateActivity('coding')}
                  disabled={!isSessionActive}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  运行代码
                </Button>
                <Button
                  onClick={() => simulateActivity('quiz')}
                  disabled={!isSessionActive}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  提交测验
                </Button>
                <Button
                  onClick={() => simulateActivity('notes')}
                  disabled={!isSessionActive}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  创建笔记
                </Button>
                <Button
                  onClick={() => simulateActivity('interactions')}
                  disabled={!isSessionActive}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  模拟交互
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* 活动日志 */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>活动日志</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {testData.actions.length > 0 ? (
                  testData.actions.map((action, index) => (
                    <p key={index} className="text-sm text-gray-600 font-mono">
                      {action}
                    </p>
                  ))
                ) : (
                  <p className="text-sm text-gray-400">暂无活动记录</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 进度详情 */}
        <TabsContent value="progress">
          <div className="space-y-6">
            {currentProgress && (
              <Card>
                <CardHeader>
                  <CardTitle>当前进度结果</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">综合进度</p>
                      <p className="text-xl font-bold">{currentProgress.overallProgress.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">置信度</p>
                      <p className="text-xl font-bold">{currentProgress.confidence.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">计算时间</p>
                      <p className="text-sm">{new Date(currentProgress.calculatedAt).toLocaleTimeString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">会话ID</p>
                      <p className="text-xs font-mono">{currentProgress.sessionId}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {sessionStats && (
              <Card>
                <CardHeader>
                  <CardTitle>会话统计</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">总交互次数</p>
                      <p className="text-xl font-bold">{sessionStats.totalInteractions}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">活跃时间</p>
                      <p className="text-xl font-bold">{Math.floor(sessionStats.activeTime / 60)}分钟</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">空闲时间</p>
                      <p className="text-xl font-bold">{Math.floor(sessionStats.idleTime / 60)}分钟</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">学习活动数</p>
                      <p className="text-xl font-bold">{sessionStats.activitiesCount}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {detailedProgress && (
              <Card>
                <CardHeader>
                  <CardTitle>详细进度信息</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <p className="font-semibold mb-2">最近会话</p>
                      <div className="space-y-2">
                        {detailedProgress.recentSessions.slice(0, 3).map((session, index) => (
                          <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <div>
                              <p className="text-sm font-medium">{session.chapterId}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(session.startTime).toLocaleString()}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold">{session.progress.toFixed(1)}%</p>
                              <p className="text-xs text-gray-500">{session.duration.toFixed(0)}分钟</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {detailedProgress.trendAnalysis && (
                      <div>
                        <p className="font-semibold mb-2">趋势分析</p>
                        <div className="p-3 bg-blue-50 rounded">
                          <p className="text-sm">
                            趋势: <Badge>{detailedProgress.trendAnalysis.trend}</Badge>
                          </p>
                          <p className="text-sm mt-1">
                            变化: {detailedProgress.trendAnalysis.recentChange.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* 用户画像 */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                学习画像
              </CardTitle>
            </CardHeader>
            <CardContent>
              {profile ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600">学习速度</p>
                      <Badge variant="outline">{learningSpeed}</Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">偏好学习时间</p>
                      <Badge variant="outline">{preferredTime}</Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">交互风格</p>
                      <Badge variant="outline">{profile.interactionStyle}</Badge>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">专注时长</p>
                      <p className="text-lg font-semibold">{attentionSpan} 分钟</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600">学习一致性</p>
                      <div className="flex items-center space-x-2">
                        <Progress value={profile.learningConsistency} className="flex-1" />
                        <span className="text-sm">{profile.learningConsistency.toFixed(1)}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">画像置信度</p>
                      <div className="flex items-center space-x-2">
                        <Progress value={profile.profileMetadata.confidenceLevel} className="flex-1" />
                        <span className="text-sm">{profile.profileMetadata.confidenceLevel}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">最后更新</p>
                      <p className="text-sm text-gray-500">
                        {new Date(profile.profileMetadata.lastProfileUpdate).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">暂无用户画像数据</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 洞察推荐 */}
        <TabsContent value="insights">
          <div className="space-y-6">
            {recommendations.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Lightbulb className="w-5 h-5 mr-2" />
                    智能推荐
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recommendations.map((rec, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-semibold">{rec.title}</h4>
                          <Badge variant={rec.priority === 'high' ? 'destructive' : 'secondary'}>
                            {rec.priority}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{rec.description}</p>
                        <div className="text-xs text-gray-500">
                          <p>预期影响: {rec.estimatedImpact}%</p>
                          <p>预计用时: {rec.implementation.estimatedTime} 分钟</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {insights.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Brain className="w-5 h-5 mr-2" />
                    学习洞察
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {insights.map((insight, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-semibold flex items-center">
                            {insight.celebratory && <CheckCircle className="w-4 h-4 mr-1 text-green-500" />}
                            {insight.title}
                          </h4>
                          <Badge variant="outline">{insight.type}</Badge>
                        </div>
                        <p className="text-sm text-gray-600">{insight.description}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {recommendations.length === 0 && insights.length === 0 && (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-gray-500">开始学习会话后将生成个性化推荐和洞察</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};