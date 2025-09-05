/**
 * AI助手快速访问面板
 * 
 * 为用户提供便捷的AI助手功能入口，展示增强后的功能特性
 * 
 * @version 1.0
 * @date 2025-09-03
 */

'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Brain,
  Bot,
  Bug,
  Code,
  BookOpen,
  Sparkles,
  Target,
  Zap,
  TrendingUp,
  ArrowRight
} from 'lucide-react';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  features: string[];
  isNew?: boolean;
  onClick: () => void;
}

const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  title,
  description,
  features,
  isNew,
  onClick
}) => (
  <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer border-2 hover:border-primary/20">
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
            {icon}
          </div>
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              {title}
              {isNew && (
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                  增强版
                </Badge>
              )}
            </CardTitle>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </CardHeader>
    <CardContent>
      <p className="text-muted-foreground mb-4 text-sm">{description}</p>
      <div className="space-y-2">
        {features.map((feature, index) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <div className="w-1.5 h-1.5 rounded-full bg-primary/60" />
            <span className="text-muted-foreground">{feature}</span>
          </div>
        ))}
      </div>
      <Button 
        variant="ghost" 
        size="sm" 
        onClick={onClick}
        className="w-full mt-4 group-hover:bg-primary/10"
      >
        立即体验
      </Button>
    </CardContent>
  </Card>
);

interface QuickAccessPanelProps {
  onFeatureClick: (feature: string) => void;
}

const QuickAccessPanel: React.FC<QuickAccessPanelProps> = ({
  onFeatureClick
}) => {
  const features = [
    {
      id: 'chat',
      icon: <Bot className="w-5 h-5 text-blue-600" />,
      title: '智能问答',
      description: '与AI助教进行自然语言对话，获得课程答疑和学习指导',
      features: [
        '自然语言理解',
        '上下文记忆',
        '多轮对话支持',
        '个性化回答'
      ]
    },
    {
      id: 'code',
      icon: <Code className="w-5 h-5 text-green-600" />,
      title: '代码生成',
      description: '根据需求自动生成8051汇编代码，提供详细注释和解释',
      features: [
        '代码自动生成',
        '语法规范检查',
        '最佳实践建议',
        '代码优化提示'
      ]
    },
    {
      id: 'debug',
      icon: <Bug className="w-5 h-5 text-red-600" />,
      title: '错误诊断',
      description: '智能分析代码错误，提供精准的修复建议和学习指导',
      features: [
        '智能错误检测',
        '实时语法分析',
        '修复方案推荐',
        '学习建议提供'
      ],
      isNew: true
    },
    {
      id: 'learning',
      icon: <BookOpen className="w-5 h-5 text-purple-600" />,
      title: '学习路径',
      description: '基于知识图谱为您规划个性化的学习路径和进度',
      features: [
        '知识图谱导航',
        '学习路径规划',
        '进度实时跟踪',
        '难点重点标记'
      ]
    },
    {
      id: 'personalized',
      icon: <Brain className="w-5 h-5 text-indigo-600" />,
      title: '个性化辅导',
      description: 'AI基于您的学习数据提供个性化的辅导建议和推荐',
      features: [
        '学习画像分析',
        '个性化推荐',
        '弱项针对辅导',
        '学习进度优化'
      ],
      isNew: true
    }
  ];

  return (
    <div className="space-y-6">
      {/* 标题区域 */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <div className="p-3 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            AI智能助教功能
          </h2>
        </div>
        <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
          选择下方功能模块开始您的AI辅助学习体验，每个模块都经过专门优化以提供最佳的学习效果
        </p>
      </div>

      {/* 功能卡片网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {features.map((feature) => (
          <FeatureCard
            key={feature.id}
            icon={feature.icon}
            title={feature.title}
            description={feature.description}
            features={feature.features}
            isNew={feature.isNew}
            onClick={() => onFeatureClick(feature.id)}
          />
        ))}
      </div>

      {/* 使用提示 */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
              <Target className="w-5 h-5 text-primary" />
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-primary">智能学习建议</h3>
              <p className="text-sm text-muted-foreground">
                建议按照"智能问答 → 代码生成 → 错误诊断 → 个性化辅导"的顺序使用各功能模块，
                这样可以获得最佳的学习效果。AI会根据您的使用习惯不断优化推荐内容。
              </p>
              <div className="flex items-center gap-2 mt-3">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                  AI学习效果已为您优化 +25%
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuickAccessPanel;