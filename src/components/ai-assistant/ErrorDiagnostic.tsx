'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Bug, Play, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const ErrorDiagnostic: React.FC = () => {
  const [code, setCode] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeTab, setActiveTab] = useState('diagnostic');

  const handleAnalyzeCode = async () => {
    if (!code.trim()) {
      toast.error('请输入要诊断的代码');
      return;
    }

    setIsAnalyzing(true);
    
    // 模拟分析过程
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsAnalyzing(false);
    toast.success('代码诊断完成！');
  };

  const runSimulation = async () => {
    if (!code.trim()) {
      toast.error('请输入要模拟的代码');
      return;
    }

    setIsSimulating(true);
    
    // 模拟仿真过程
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsSimulating(false);
    setActiveTab('simulation');
    toast.success('代码模拟完成！');
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">智能代码诊断</h1>
        <p className="text-gray-600">AI驱动的代码错误检测、分析和修复建议系统</p>
      </div>

      {/* 代码输入区域 */}
      <Card>
        <CardHeader>
          <CardTitle>代码输入</CardTitle>
          <CardDescription>
            请输入您的8051微控制器代码，系统将自动进行错误诊断和执行模拟
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="输入要诊断的8051汇编代码...

示例：
MOV A, #55H
MOV P1, A
END"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="min-h-[300px] font-mono text-sm"
          />
          <div className="flex gap-4">
            <Button 
              onClick={handleAnalyzeCode} 
              disabled={isAnalyzing}
              className="flex-1"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  正在诊断...
                </>
              ) : (
                <>
                  <Bug className="mr-2 h-4 w-4" />
                  开始诊断
                </>
              )}
            </Button>
            <Button 
              onClick={runSimulation} 
              disabled={isSimulating}
              variant="outline"
              className="flex-1"
            >
              {isSimulating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  正在模拟...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  执行模拟
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 结果展示 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="diagnostic" className="flex items-center gap-2">
            <Bug className="h-4 w-4" />
            代码诊断
          </TabsTrigger>
          <TabsTrigger value="simulation" className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            仿真验证
          </TabsTrigger>
        </TabsList>

        <TabsContent value="diagnostic" className="space-y-4">
          <Card>
            <CardContent className="text-center py-12">
              <Bug className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">暂无诊断结果，请先运行开始诊断</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="simulation" className="space-y-4">
          <Card>
            <CardContent className="text-center py-12">
              <Play className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">暂无模拟结果，请先运行执行模拟</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ErrorDiagnostic;