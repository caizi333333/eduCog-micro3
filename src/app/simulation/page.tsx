'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  PanelLeftClose,
  PanelLeftOpen,
  Cpu,
  CheckCircle,
  Zap,
  FileText
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSimulator } from '@/hooks/useSimulator';
import { experiments } from '@/lib/experiment-config';
import { LearningModuleWithProgress } from '@/components/LearningModuleWithProgress';
// Task 005: Lazy load heavy simulation components
import { 
  LazyCodeEditor, 
  LazyControlPanel, 
  LazyStatusMonitor 
} from '@/lib/lazy-components';
import { HardwareVisualization } from '@/components/simulation/hardware';
import ExperimentSelector from '@/components/simulation/ExperimentSelector';
import { useSimulationState, useSimulationActions, useSidebarState } from '@/stores';

export default function SimulationPage() {
  const {
    code,
    setCode,
    simulatorState,
    isRunning,
    fault,
    result,
    selectedExperiment,
    experimentStatus,
    runSimulation,
    stepSimulation,
    resetSimulation,
    loadExperiment,
    loadExperimentStatus,
    completeExperiment
  } = useSimulator();
  
  // Use store for simulation state
  const simulation = useSimulationState();
  const { addBreakpoint, removeBreakpoint } = useSimulationActions();
  
  // Use store for UI state
  const { collapsed: sidebarCollapsed, setCollapsed: setSidebarCollapsed } = useSidebarState();
  
  // Keep this local as it's just a filter state
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');

  // 从hook中获取错误信息和当前行
  const error = fault;
  const currentLine = simulatorState?.currentLine || -1;
  
  // 组件加载时获取实验状态
  useEffect(() => {
    loadExperimentStatus();
  }, [loadExperimentStatus]);

  const handleExperimentSelect = (experimentId: string) => {
    // 选择实验但不自动加载代码
    console.log('选择实验:', experimentId);
  };

  const handleLoadExperiment = (experimentId: string) => {
    loadExperiment(experimentId);
  };

  const handleBreakpointToggle = (line: number) => {
    if (simulation.breakpoints.includes(line)) {
      removeBreakpoint(line);
    } else {
      addBreakpoint(line);
    }
  };

  const handleSaveProgress = () => {
    if (selectedExperiment) {
      // 保存进度但不标记为完成 - 当前hook只支持完成实验
      console.log('保存进度功能待实现');
    }
  };

  const handleCompleteExperiment = () => {
    if (selectedExperiment) {
      completeExperiment(); // 标记为完成
    }
  };

  // 计算总体进度
  const totalExperiments = experiments.length;
  const completedExperiments = Object.values(experimentStatus).filter(status => status === 'COMPLETED').length;
  const overallProgress = totalExperiments > 0 ? (completedExperiments / totalExperiments) * 100 : 0;

  return (
    <LearningModuleWithProgress
      moduleId="microprocessor-simulation"
      chapterId={selectedExperiment || 'free-mode'}
      className="min-h-screen"
    >
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        {/* 专业IDE风格的顶部菜单栏 */}
        <div className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="container mx-auto px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Cpu className="w-6 h-6 text-blue-600" />
                  <h1 className="text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    8051 微控制器开发环境
                  </h1>
                </div>
                <Badge variant="secondary" className="text-xs">
                  Keil uVision 风格
                </Badge>
              </div>
              
              <div className="flex items-center gap-3">
                {/* 总体进度显示 */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="w-4 h-4" />
                  <span>实验进度: {completedExperiments}/{totalExperiments}</span>
                  <div className="w-20">
                    <Progress value={overallProgress} className="h-2" />
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>仿真器就绪</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Zap className="w-4 h-4 text-blue-500" />
                  <span>AI辅助调试</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto p-4 h-[calc(100vh-5rem)]">
          <div className="grid grid-cols-12 gap-4 h-full">
            {/* 左侧实验选择面板 */}
            <div className={cn(
              "transition-all duration-300 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm rounded-lg border shadow-sm",
              sidebarCollapsed ? "col-span-1" : "col-span-3"
            )}>
              <div className="p-4 border-b">
                <div className="flex items-center justify-between">
                  {!sidebarCollapsed && (
                    <h3 className="font-medium flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      实验管理
                    </h3>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  >
                    {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              {!sidebarCollapsed && (
                <div className="h-[calc(100%-4rem)]">
                  <ExperimentSelector
                    selectedExperiment={selectedExperiment}
                    onExperimentSelect={handleExperimentSelect}
                    onLoadExperiment={handleLoadExperiment}
                    selectedDifficulty={selectedDifficulty}
                    onDifficultyChange={setSelectedDifficulty}
                    experimentStatus={experimentStatus}
                  />
                </div>
              )}
            </div>

            {/* 中央代码编辑器区域 */}
            <div className={cn(
              "flex flex-col gap-4 h-full",
              sidebarCollapsed ? "col-span-7" : "col-span-5"
            )}>
              {/* 代码编辑器 */}
              <div className="flex-[3] min-h-0">
                <LazyCodeEditor
                  code={code}
                  onCodeChange={setCode}
                  breakpoints={simulation.breakpoints}
                  onBreakpointToggle={handleBreakpointToggle}
                  currentLine={currentLine}
                  isRunning={isRunning}
                  onRun={runSimulation}
                  onStep={stepSimulation}
                  onReset={resetSimulation}
                  onSave={selectedExperiment ? handleSaveProgress : undefined}
                  onComplete={selectedExperiment ? handleCompleteExperiment : undefined}
                  selectedExperiment={selectedExperiment || null}
                />
              </div>

              {/* 控制面板 */}
              <div className="flex-[2] min-h-0">
                <LazyControlPanel
                  error={error}
                  result={result}
                  simulatorState={simulatorState}
                  isRunning={isRunning}
                  progress={simulatorState ? (simulatorState.currentLine / Math.max(code.split('\n').length, 1)) * 100 : 0}
                  currentInstruction={simulatorState?.memory?.[simulatorState.currentLine] || ''}
                />
              </div>
            </div>

            {/* 右侧监控面板 */}
            <div className={cn(
              "flex flex-col gap-4 h-full",
              sidebarCollapsed ? "col-span-4" : "col-span-4"
            )}>
              {/* 硬件可视化面板 */}
              <div className="flex-[3] min-h-0">
                <HardwareVisualization
                  simulatorState={simulatorState}
                  enabled={true}
                  className="h-full"
                />
              </div>
              
              {/* 状态监控面板 */}
              <div className="flex-[2] min-h-0">
                <LazyStatusMonitor
                  simulatorState={simulatorState}
                  result={result}
                  currentLine={currentLine}
                  isRunning={isRunning}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </LearningModuleWithProgress>
  );
}
