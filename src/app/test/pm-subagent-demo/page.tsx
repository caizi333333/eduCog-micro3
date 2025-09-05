'use client';

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { 
  Rocket, 
  FileText, 
  CheckSquare, 
  Users, 
  BarChart3, 
  Settings,
  Play,
  Clock,
  Target,
  Zap,
  BookOpen,
  Code,
  Bug,
  Wrench,
  TrendingUp,
  Sparkles
} from 'lucide-react';

// 模拟PM子代理系统的功能
export default function PMSubAgentDemoPage() {
  const [projectRequirement, setProjectRequirement] = useState('');
  const [projectType, setProjectType] = useState('feature_development');
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedProject, setGeneratedProject] = useState<any>(null);

  // 项目类型配置
  const projectTypes = {
    feature_development: { 
      label: '功能开发', 
      icon: Code, 
      color: 'blue',
      description: '开发新的产品功能'
    },
    bug_fixing: { 
      label: 'Bug修复', 
      icon: Bug, 
      color: 'red',
      description: '修复现有系统问题'
    },
    performance_optimization: { 
      label: '性能优化', 
      icon: TrendingUp, 
      color: 'green',
      description: '提升系统性能表现'
    },
    technical_refactoring: { 
      label: '技术重构', 
      icon: Wrench, 
      color: 'purple',
      description: '重构现有代码架构'
    },
    ui_ux_improvement: { 
      label: 'UI/UX改进', 
      icon: Sparkles, 
      color: 'pink',
      description: '优化用户界面和体验'
    },
    infrastructure_setup: { 
      label: '基础设施搭建', 
      icon: Settings, 
      color: 'gray',
      description: '搭建开发和部署环境'
    }
  };

  // 模拟PM子代理处理过程
  const handleProjectCreation = async () => {
    if (!projectRequirement.trim()) {
      alert('请输入项目需求描述');
      return;
    }

    setIsProcessing(true);

    // 模拟AI分析和项目生成过程
    await new Promise(resolve => setTimeout(resolve, 2000));

    const mockProject = generateMockProject(projectRequirement, projectType);
    setGeneratedProject(mockProject);
    setIsProcessing(false);
  };

  // 生成模拟项目结构
  const generateMockProject = (requirement: string, type: string) => {
    return {
      id: `proj_${Date.now()}`,
      title: `项目：${requirement.slice(0, 20)}...`,
      type: type,
      status: 'planning',
      createdAt: new Date().toISOString(),
      epic: {
        id: 'epic_001',
        title: `Epic: ${requirement.slice(0, 30)}`,
        description: `基于需求 "${requirement}" 创建的主要功能史诗`,
        status: 'planning',
        priority: 'high'
      },
      features: [
        {
          id: 'feature_001',
          title: '需求分析与设计',
          description: '深入分析用户需求，完成技术设计',
          status: 'pending',
          estimatedHours: 16
        },
        {
          id: 'feature_002', 
          title: '核心功能开发',
          description: '实现主要业务功能逻辑',
          status: 'pending',
          estimatedHours: 40
        },
        {
          id: 'feature_003',
          title: '用户界面实现',
          description: '开发用户交互界面',
          status: 'pending',
          estimatedHours: 24
        },
        {
          id: 'feature_004',
          title: '测试与质量保证',
          description: '完成功能测试和质量验证',
          status: 'pending',
          estimatedHours: 20
        }
      ],
      todoTasks: [
        {
          content: 'Phase 1: 项目启动会议 - 确认项目目标和范围',
          status: 'pending',
          activeForm: '召开项目启动会议',
          priority: 'high',
          estimatedHours: 2
        },
        {
          content: 'Phase 1: 需求收集和分析 - 详细了解用户需求',
          status: 'pending', 
          activeForm: '进行需求收集分析',
          priority: 'high',
          estimatedHours: 8
        },
        {
          content: 'Phase 2: 技术架构设计 - 制定技术实现方案',
          status: 'pending',
          activeForm: '设计技术架构',
          priority: 'medium',
          estimatedHours: 12
        },
        {
          content: 'Phase 2: PRD文档编写 - 创建产品需求文档',
          status: 'pending',
          activeForm: '编写PRD文档',
          priority: 'medium',
          estimatedHours: 6
        },
        {
          content: 'Phase 3: 开发环境搭建 - 配置开发和测试环境',
          status: 'pending',
          activeForm: '搭建开发环境',
          priority: 'medium',
          estimatedHours: 4
        }
      ],
      prd: {
        title: `${requirement} - 产品需求文档`,
        sections: [
          '1. 项目概述',
          '2. 用户需求分析',
          '3. 功能规格说明',
          '4. 技术架构设计',
          '5. 验收标准',
          '6. 项目时间表',
          '7. 风险评估'
        ]
      },
      timeline: {
        totalDays: 30,
        phases: [
          { name: '项目启动', duration: 3, status: 'pending' },
          { name: '详细规划', duration: 7, status: 'pending' },
          { name: '执行开发', duration: 16, status: 'pending' },
          { name: '测试交付', duration: 4, status: 'pending' }
        ]
      }
    };
  };

  const getProjectTypeConfig = (type: string) => {
    return projectTypes[type as keyof typeof projectTypes] || projectTypes.feature_development;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300';
      case 'medium': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300';
      case 'low': return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-blue-900/20 dark:to-purple-900/20">
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-8">
          {/* 页面标题 */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              PM子代理系统演示
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              展示智能项目管理子代理如何自动分解需求、生成PRD、创建任务列表和管理项目进度
            </p>
            
            {/* 特性亮点 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              <Card className="p-4 text-center">
                <Rocket className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                <div className="font-bold text-blue-700">智能规划</div>
                <div className="text-sm text-muted-foreground">AI驱动项目分解</div>
              </Card>
              <Card className="p-4 text-center">
                <FileText className="h-8 w-8 text-green-600 mx-auto mb-2" />
                <div className="font-bold text-green-700">自动文档</div>
                <div className="text-sm text-muted-foreground">PRD自动生成</div>
              </Card>
              <Card className="p-4 text-center">
                <CheckSquare className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                <div className="font-bold text-purple-700">任务管理</div>
                <div className="text-sm text-muted-foreground">TodoWrite集成</div>
              </Card>
              <Card className="p-4 text-center">
                <BarChart3 className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                <div className="font-bold text-yellow-700">质量控制</div>
                <div className="text-sm text-muted-foreground">多维度质检</div>
              </Card>
            </div>
          </div>

          {/* 项目创建区域 */}
          <Card className="p-8">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Rocket className="h-6 w-6 text-blue-500" />
              创建新项目
            </h2>
            
            <div className="space-y-6">
              {/* 项目类型选择 */}
              <div>
                <label className="block text-sm font-medium mb-3">选择项目类型</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(projectTypes).map(([key, config]) => {
                    const Icon = config.icon;
                    return (
                      <Card 
                        key={key}
                        className={cn(
                          'p-4 cursor-pointer transition-all duration-200 hover:shadow-md',
                          projectType === key ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                        )}
                        onClick={() => setProjectType(key)}
                      >
                        <div className="text-center space-y-2">
                          <Icon className={cn('h-8 w-8 mx-auto', `text-${config.color}-600`)} />
                          <div className="font-semibold text-sm">{config.label}</div>
                          <div className="text-xs text-muted-foreground">{config.description}</div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>

              {/* 需求输入 */}
              <div>
                <label className="block text-sm font-medium mb-2">项目需求描述</label>
                <Textarea
                  placeholder="请详细描述您的项目需求，例如：开发一个用户管理系统，支持注册、登录、权限管理等功能..."
                  value={projectRequirement}
                  onChange={(e) => setProjectRequirement(e.target.value)}
                  className="min-h-[100px]"
                />
              </div>

              {/* 创建按钮 */}
              <Button 
                onClick={handleProjectCreation}
                disabled={isProcessing}
                size="lg"
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
                    AI正在分析需求并生成项目计划...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    启动PM子代理创建项目
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* 生成的项目展示 */}
          {generatedProject && (
            <Card className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold">项目分析结果</h2>
                <Badge className="bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300">
                  ✅ 生成完成
                </Badge>
              </div>

              <Tabs defaultValue="overview" className="space-y-6">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="overview">项目概览</TabsTrigger>
                  <TabsTrigger value="epic">Epic分解</TabsTrigger>
                  <TabsTrigger value="tasks">TodoWrite任务</TabsTrigger>
                  <TabsTrigger value="prd">PRD大纲</TabsTrigger>
                  <TabsTrigger value="timeline">项目时间表</TabsTrigger>
                </TabsList>

                {/* 项目概览 */}
                <TabsContent value="overview" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="p-6">
                      <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <Target className="h-5 w-5 text-blue-500" />
                        项目信息
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <div className="text-sm text-muted-foreground">项目标题</div>
                          <div className="font-medium">{generatedProject.title}</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">项目类型</div>
                          <Badge className={cn(
                            'text-xs',
                            getPriorityColor(generatedProject.epic.priority)
                          )}>
                            {getProjectTypeConfig(generatedProject.type).label}
                          </Badge>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">创建时间</div>
                          <div className="font-medium">
                            {new Date(generatedProject.createdAt).toLocaleString('zh-CN')}
                          </div>
                        </div>
                      </div>
                    </Card>

                    <Card className="p-6">
                      <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-green-500" />
                        项目统计
                      </h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">总预估工时</span>
                          <span className="font-bold text-green-600">
                            {generatedProject.features.reduce((sum: number, f: any) => sum + f.estimatedHours, 0)}小时
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">功能特性数</span>
                          <span className="font-bold text-blue-600">{generatedProject.features.length}个</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">待办任务数</span>
                          <span className="font-bold text-purple-600">{generatedProject.todoTasks.length}个</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">预计工期</span>
                          <span className="font-bold text-orange-600">{generatedProject.timeline.totalDays}天</span>
                        </div>
                      </div>
                    </Card>
                  </div>
                </TabsContent>

                {/* Epic分解 */}
                <TabsContent value="epic" className="space-y-6">
                  <Card className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <Rocket className="h-5 w-5 text-purple-500" />
                      Epic: {generatedProject.epic.title}
                    </h3>
                    <p className="text-muted-foreground mb-6">{generatedProject.epic.description}</p>
                    
                    <div className="space-y-4">
                      <h4 className="font-medium">包含的功能特性</h4>
                      <div className="grid gap-4">
                        {generatedProject.features.map((feature: any, index: number) => (
                          <Card key={feature.id} className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h5 className="font-medium mb-1">{feature.title}</h5>
                                <p className="text-sm text-muted-foreground mb-2">{feature.description}</p>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">
                                    <Clock className="h-3 w-3 mr-1" />
                                    {feature.estimatedHours}小时
                                  </Badge>
                                  <Badge className={cn('text-xs', 
                                    feature.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : ''
                                  )}>
                                    {feature.status === 'pending' ? '待开始' : feature.status}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </Card>
                </TabsContent>

                {/* TodoWrite任务 */}
                <TabsContent value="tasks" className="space-y-6">
                  <Card className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <CheckSquare className="h-5 w-5 text-green-500" />
                      自动生成的TodoWrite任务列表
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      这些任务将自动添加到你的TodoWrite工具中，按阶段有序执行
                    </p>
                    
                    <div className="space-y-3">
                      {generatedProject.todoTasks.map((task: any, index: number) => (
                        <Card key={index} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3">
                              <div className={cn(
                                'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
                                task.priority === 'high' ? 'bg-red-500 text-white' :
                                task.priority === 'medium' ? 'bg-yellow-500 text-white' :
                                'bg-green-500 text-white'
                              )}>
                                {index + 1}
                              </div>
                              <div className="flex-1">
                                <h5 className="font-medium mb-1">{task.content}</h5>
                                <p className="text-sm text-muted-foreground mb-2">{task.activeForm}</p>
                                <div className="flex items-center gap-2">
                                  <Badge className={cn('text-xs', getPriorityColor(task.priority))}>
                                    {task.priority === 'high' ? '高优先级' : 
                                     task.priority === 'medium' ? '中优先级' : '低优先级'}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs">
                                    <Clock className="h-3 w-3 mr-1" />
                                    {task.estimatedHours}h
                                  </Badge>
                                  <Badge variant="outline" className="text-xs">
                                    {task.status === 'pending' ? '等待执行' : task.status}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </Card>
                </TabsContent>

                {/* PRD大纲 */}
                <TabsContent value="prd" className="space-y-6">
                  <Card className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <FileText className="h-5 w-5 text-blue-500" />
                      {generatedProject.prd.title}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      PM子代理自动生成的PRD文档大纲，包含项目需求的完整结构
                    </p>
                    
                    <div className="space-y-3">
                      {generatedProject.prd.sections.map((section: string, index: number) => (
                        <Card key={index} className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                              <span className="text-sm font-bold text-blue-600">{index + 1}</span>
                            </div>
                            <h5 className="font-medium">{section}</h5>
                          </div>
                        </Card>
                      ))}
                    </div>
                    
                    <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        💡 完整的PRD文档将由PM子代理根据项目进展逐步完善，包含详细的需求分析、技术规格和验收标准。
                      </p>
                    </div>
                  </Card>
                </TabsContent>

                {/* 项目时间表 */}
                <TabsContent value="timeline" className="space-y-6">
                  <Card className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <Clock className="h-5 w-5 text-orange-500" />
                      项目时间表
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6">
                      预计总工期：{generatedProject.timeline.totalDays}天，分4个阶段执行
                    </p>
                    
                    <div className="space-y-4">
                      {generatedProject.timeline.phases.map((phase: any, index: number) => (
                        <Card key={index} className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                'w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold',
                                'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                              )}>
                                {index + 1}
                              </div>
                              <div>
                                <h5 className="font-medium">{phase.name}</h5>
                                <p className="text-sm text-muted-foreground">
                                  预计 {phase.duration} 天完成
                                </p>
                              </div>
                            </div>
                            <Badge className={cn(
                              'text-xs',
                              phase.status === 'pending' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300' : ''
                            )}>
                              {phase.status === 'pending' ? '待开始' : phase.status}
                            </Badge>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </Card>
                </TabsContent>
              </Tabs>
            </Card>
          )}

          {/* 系统特性说明 */}
          <Card className="p-8 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
            <h2 className="text-2xl font-bold mb-6 text-center">PM子代理系统核心特性</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full mx-auto flex items-center justify-center">
                  <Zap className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="font-semibold">智能项目分解</h3>
                <p className="text-sm text-muted-foreground">
                  AI自动将复杂需求分解为Epic、Feature、Task三层结构
                </p>
              </div>

              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full mx-auto flex items-center justify-center">
                  <CheckSquare className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="font-semibold">TodoWrite深度集成</h3>
                <p className="text-sm text-muted-foreground">
                  自动生成符合TodoWrite格式的任务，支持优先级和时间估算
                </p>
              </div>

              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/20 rounded-full mx-auto flex items-center justify-center">
                  <FileText className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="font-semibold">PRD自动生成</h3>
                <p className="text-sm text-muted-foreground">
                  基于需求自动生成标准化的产品需求文档结构
                </p>
              </div>

              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900/20 rounded-full mx-auto flex items-center justify-center">
                  <BarChart3 className="h-8 w-8 text-yellow-600" />
                </div>
                <h3 className="font-semibold">质量控制体系</h3>
                <p className="text-sm text-muted-foreground">
                  内置多维度质量检查，确保项目交付质量
                </p>
              </div>

              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full mx-auto flex items-center justify-center">
                  <Target className="h-8 w-8 text-red-600" />
                </div>
                <h3 className="font-semibold">风险识别管理</h3>
                <p className="text-sm text-muted-foreground">
                  主动识别项目风险，提供缓解方案和预警
                </p>
              </div>

              <div className="text-center space-y-3">
                <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/20 rounded-full mx-auto flex items-center justify-center">
                  <Users className="h-8 w-8 text-indigo-600" />
                </div>
                <h3 className="font-semibold">最佳实践指导</h3>
                <p className="text-sm text-muted-foreground">
                  内置48+条行业最佳实践，提供专业项目管理指导
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}