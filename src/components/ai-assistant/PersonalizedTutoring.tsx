/**
 * 个性化辅导组件
 * 
 * 基于用户学习进度和能力水平提供个性化的AI辅导服务
 * 包括学习状态分析、知识薄弱点识别、个性化学习建议
 * 
 * @version 1.0
 * @date 2025-09-03
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { aiHandlers } from '@/lib/ai-response-handler';
import { 
  Brain, 
  User, 
  TrendingUp, 
  Target, 
  BookOpen, 
  Lightbulb,
  AlertCircle,
  CheckCircle,
  Clock,
  Star,
  Award,
  Zap,
  BarChart3,
  Eye
} from 'lucide-react';

// 学习者画像接口
interface UserProfile {
  id: string;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
  strengths: string[];
  weaknesses: string[];
  preferredPace: 'slow' | 'moderate' | 'fast';
  completedExperiments: number;
  totalTimeSpent: number; // 分钟
  averageScore: number;
  lastActiveDate: string;
}

// 个性化推荐接口
interface PersonalizedRecommendation {
  id: string;
  type: 'concept' | 'practice' | 'review' | 'challenge';
  title: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  estimatedTime: number; // 分钟
  prerequisites: string[];
  benefits: string[];
  priority: 'high' | 'medium' | 'low';
}

// 学习分析数据
interface LearningAnalytics {
  conceptMastery: Record<string, number>; // 0-100
  practiceFrequency: Record<string, number>;
  errorPatterns: string[];
  learningTrends: {
    date: string;
    score: number;
    timeSpent: number;
  }[];
  nextGoals: string[];
}

// 模拟用户数据
const mockUserProfile: UserProfile = {
  id: 'user123',
  name: '学习者',
  level: 'intermediate',
  learningStyle: 'visual',
  strengths: ['逻辑思维', '硬件理解', '调试能力'],
  weaknesses: ['中断处理', '定时器配置', '串口通信'],
  preferredPace: 'moderate',
  completedExperiments: 12,
  totalTimeSpent: 360,
  averageScore: 78,
  lastActiveDate: '2025-09-03'
};

const mockAnalytics: LearningAnalytics = {
  conceptMastery: {
    '基础指令': 95,
    '寻址方式': 88,
    '中断系统': 45,
    '定时器': 52,
    '串口通信': 38,
    '存储器': 82
  },
  practiceFrequency: {
    '指令执行': 25,
    '端口控制': 18,
    '中断处理': 5,
    '定时器应用': 8
  },
  errorPatterns: [
    '中断向量地址错误',
    '定时器初值计算错误',
    '串口波特率配置问题'
  ],
  learningTrends: [
    { date: '2025-09-01', score: 72, timeSpent: 45 },
    { date: '2025-09-02', score: 76, timeSpent: 52 },
    { date: '2025-09-03', score: 78, timeSpent: 48 }
  ],
  nextGoals: [
    '掌握中断系统原理',
    '熟练配置定时器',
    '理解串口通信协议'
  ]
};

const PersonalizedTutoring: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile>(mockUserProfile);
  const [analytics, setAnalytics] = useState<LearningAnalytics>(mockAnalytics);
  const [recommendations, setRecommendations] = useState<PersonalizedRecommendation[]>([]);
  const [activeTab, setActiveTab] = useState('profile');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // 生成个性化推荐
  const generateRecommendations = useCallback(async () => {
    setIsAnalyzing(true);
    
    const result = await aiHandlers.personalizedRecommendation.execute(
      async () => {
        // 模拟AI分析过程
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const newRecommendations: PersonalizedRecommendation[] = [
          {
            id: 'rec1',
            type: 'concept',
            title: '中断系统深度理解',
            description: '针对您在中断处理方面的薄弱环节，建议深入学习8051中断系统的工作原理和配置方法。',
            difficulty: 3,
            estimatedTime: 45,
            prerequisites: ['基础指令', '寻址方式'],
            benefits: ['提升系统编程能力', '理解实时响应机制'],
            priority: 'high'
          },
          {
            id: 'rec2',
            type: 'practice',
            title: '定时器配置实战练习',
            description: '通过实际项目练习定时器的各种工作模式，掌握定时器初值计算和中断处理。',
            difficulty: 2,
            estimatedTime: 30,
            prerequisites: ['定时器基础概念'],
            benefits: ['掌握定时器配置', '提升计算能力'],
            priority: 'high'
          },
          {
            id: 'rec3',
            type: 'review',
            title: '串口通信协议复习',
            description: '复习串口通信的基本原理，重点关注波特率计算和数据格式设置。',
            difficulty: 2,
            estimatedTime: 25,
            prerequisites: [],
            benefits: ['强化通信基础', '解决配置问题'],
            priority: 'medium'
          }
        ];
        
        return newRecommendations;
      },
      () => {
        console.log('Generating personalized recommendations...');
      },
      (retryCount) => {
        console.log(`Recommendation generation retry: ${retryCount}`);
      }
    );
    
    if (result.success && result.data) {
      setRecommendations(result.data);
    }
    
    setIsAnalyzing(false);
  }, []);

  useEffect(() => {
    generateRecommendations();
  }, [generateRecommendations]);

  // 渲染学习者画像
  const renderUserProfile = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            学习者画像
          </CardTitle>
          <CardDescription>
            基于您的学习历史和表现分析的个人特征
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-2">基本信息</h4>
              <div className="space-y-2 text-sm">
                <div>学习水平: <Badge variant="secondary">{userProfile.level}</Badge></div>
                <div>学习风格: <Badge variant="outline">{userProfile.learningStyle}</Badge></div>
                <div>学习节奏: <Badge variant="outline">{userProfile.preferredPace}</Badge></div>
                <div>平均分数: <span className="font-mono">{userProfile.averageScore}%</span></div>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">学习统计</h4>
              <div className="space-y-2 text-sm">
                <div>完成实验: <span className="font-mono">{userProfile.completedExperiments}</span> 个</div>
                <div>学习时长: <span className="font-mono">{userProfile.totalTimeSpent}</span> 分钟</div>
                <div>最后活跃: {userProfile.lastActiveDate}</div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-500" />
                优势领域
              </h4>
              <div className="flex flex-wrap gap-2">
                {userProfile.strengths.map((strength, index) => (
                  <Badge key={index} variant="default" className="bg-green-100 text-green-800">
                    {strength}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2 flex items-center gap-2">
                <Target className="w-4 h-4 text-red-500" />
                待提升领域
              </h4>
              <div className="flex flex-wrap gap-2">
                {userProfile.weaknesses.map((weakness, index) => (
                  <Badge key={index} variant="destructive" className="bg-red-100 text-red-800">
                    {weakness}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // 渲染学习分析
  const renderLearningAnalytics = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            知识掌握度分析
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(analytics.conceptMastery).map(([concept, mastery]) => (
              <div key={concept}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium">{concept}</span>
                  <span className="text-sm text-muted-foreground">{mastery}%</span>
                </div>
                <Progress value={mastery} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            常见错误模式
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {analytics.errorPatterns.map((pattern, index) => (
              <Alert key={index}>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{pattern}</AlertDescription>
              </Alert>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // 渲染个性化推荐
  const renderRecommendations = () => (
    <div className="space-y-6">
      {isAnalyzing ? (
        <Card>
          <CardContent className="flex items-center justify-center p-8">
            <div className="text-center space-y-2">
              <Brain className="w-8 h-8 mx-auto animate-pulse" />
              <p>AI正在分析您的学习情况...</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {recommendations.map((rec) => (
            <Card key={rec.id} className="border-l-4 border-l-blue-500">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{rec.title}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={rec.priority === 'high' ? 'destructive' : rec.priority === 'medium' ? 'default' : 'secondary'}>
                      {rec.priority === 'high' ? '高优先级' : rec.priority === 'medium' ? '中优先级' : '低优先级'}
                    </Badge>
                    <Badge variant="outline">难度 {rec.difficulty}/5</Badge>
                  </div>
                </div>
                <CardDescription>{rec.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      预计时间: {rec.estimatedTime} 分钟
                    </div>
                    <div className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      类型: {rec.type === 'concept' ? '概念学习' : rec.type === 'practice' ? '实践练习' : rec.type === 'review' ? '复习巩固' : '挑战进阶'}
                    </div>
                  </div>

                  {rec.prerequisites.length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium mb-1">前置要求:</h5>
                      <div className="flex flex-wrap gap-1">
                        {rec.prerequisites.map((prereq, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {prereq}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <h5 className="text-sm font-medium mb-1">学习收益:</h5>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {rec.benefits.map((benefit, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <CheckCircle className="w-3 h-3 text-green-500" />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button size="sm" className="flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      开始学习
                    </Button>
                    <Button size="sm" variant="outline" className="flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      查看详情
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <div className="text-center">
            <Button variant="outline" onClick={generateRecommendations} className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              重新分析推荐
            </Button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Brain className="w-6 h-6" />
          个性化AI辅导
        </h2>
        <p className="text-muted-foreground">
          基于您的学习数据和表现，为您提供个性化的学习建议和辅导方案
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">学习画像</TabsTrigger>
          <TabsTrigger value="analytics">学习分析</TabsTrigger>
          <TabsTrigger value="recommendations">个性推荐</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-4">
          {renderUserProfile()}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          {renderLearningAnalytics()}
        </TabsContent>

        <TabsContent value="recommendations" className="space-y-4">
          {renderRecommendations()}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PersonalizedTutoring;