import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Terminal, AlertTriangle, CheckCircle, Clock, Cpu, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { type SimulatorState } from '@/lib/simulator';

interface ControlPanelProps {
  error: string | null;
  result: any;
  simulatorState: SimulatorState | null;
  isRunning: boolean;
  progress: number;
  currentInstruction: string;
  className?: string;
}

interface SmartDiagnosticsProps {
  fault: string;
  result: any;
  simulatorState: SimulatorState | null;
}

const SmartDiagnostics: React.FC<SmartDiagnosticsProps> = ({ 
  fault, 
  result, 
  simulatorState 
}) => {
  const getDiagnosticInfo = () => {
    if (!fault && result) {
      return {
        type: 'success',
        title: '程序执行成功',
        description: '程序已正常执行完成，所有指令都已处理。',
        suggestions: [
          '检查输出结果是否符合预期',
          '观察寄存器和端口状态变化',
          '可以尝试修改代码进行进一步实验'
        ]
      };
    }

    if (fault) {
      // 分析常见错误类型
      if (fault.includes('语法错误') || fault.includes('syntax')) {
        return {
          type: 'error',
          title: '语法错误',
          description: '代码中存在语法错误，请检查指令格式。',
          suggestions: [
            '检查指令拼写是否正确',
            '确认操作数格式是否符合要求',
            '检查标签和跳转地址是否正确',
            '确保每行只有一条指令'
          ]
        };
      }

      if (fault.includes('地址') || fault.includes('address')) {
        return {
          type: 'error',
          title: '地址错误',
          description: '程序中存在无效的内存地址访问。',
          suggestions: [
            '检查跳转地址是否在有效范围内',
            '确认数据存储地址是否正确',
            '检查堆栈操作是否溢出',
            '验证间接寻址的地址计算'
          ]
        };
      }

      if (fault.includes('寄存器') || fault.includes('register')) {
        return {
          type: 'error',
          title: '寄存器错误',
          description: '寄存器操作存在问题。',
          suggestions: [
            '检查寄存器名称是否正确',
            '确认寄存器组选择是否正确',
            '检查特殊功能寄存器的使用',
            '验证寄存器数据类型匹配'
          ]
        };
      }

      return {
        type: 'error',
        title: '执行错误',
        description: fault || '程序执行过程中发生未知错误。',
        suggestions: [
          '检查代码逻辑是否正确',
          '确认所有变量都已正确初始化',
          '检查循环条件是否会导致死循环',
          '验证中断和子程序调用'
        ]
      };
    }

    return {
      type: 'info',
      title: '等待执行',
      description: '请编写代码并点击执行按钮开始仿真。',
      suggestions: [
        '选择一个实验模板快速开始',
        '编写8051汇编代码',
        '设置断点进行调试',
        '使用单步执行观察程序流程'
      ]
    };
  };

  const diagnosticInfo = getDiagnosticInfo();

  const getIcon = () => {
    switch (diagnosticInfo.type) {
      case 'success': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      default: return <Cpu className="w-5 h-5 text-blue-500" />;
    }
  };

  const getAlertVariant = () => {
    switch (diagnosticInfo.type) {
      case 'error': return 'destructive' as const;
      default: return 'default' as const;
    }
  };

  return (
    <div className="space-y-4">
      <Alert variant={getAlertVariant()}>
        <div className="flex items-start gap-3">
          {getIcon()}
          <div className="flex-1">
            <h4 className="text-sm font-medium mb-1">{diagnosticInfo.title}</h4>
            <AlertDescription className="text-xs">
              {diagnosticInfo.description}
            </AlertDescription>
          </div>
        </div>
      </Alert>

      {diagnosticInfo.suggestions.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">建议解决方案</div>
          <ul className="space-y-1">
            {diagnosticInfo.suggestions.map((suggestion, index) => (
              <li key={index} className="text-xs flex items-start gap-2">
                <div className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0" />
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 性能统计 */}
      {simulatorState && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">执行统计</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Clock className="w-3 h-3" />
              <span>周期: {simulatorState.pc}</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-3 h-3" />
              <span>指令: {simulatorState.currentLine + 1}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ExecutionProgressProps {
  isRunning: boolean;
  progress: number;
  currentInstruction: string;
}

const ExecutionProgress: React.FC<ExecutionProgressProps> = ({
  isRunning,
  progress,
  currentInstruction
}) => {
  return (
    <div className="space-y-4">
      {/* 执行进度 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">执行进度</span>
          <span className="font-medium">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* 当前状态 */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-muted-foreground">执行状态</div>
        <div className="flex items-center gap-2">
          <Badge 
            variant={isRunning ? "default" : "secondary"}
            className={cn(
              "text-xs",
              isRunning && "bg-green-100 text-green-700 animate-pulse"
            )}
          >
            {isRunning ? '运行中' : '已停止'}
          </Badge>
          {isRunning && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>正在执行...</span>
            </div>
          )}
        </div>
      </div>

      {/* 当前指令 */}
      {currentInstruction && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-muted-foreground">当前指令</div>
          <div className="p-2 bg-muted/50 rounded border font-mono text-xs">
            {currentInstruction || '无'}
          </div>
        </div>
      )}

      {/* 执行提示 */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-muted-foreground">操作提示</div>
        <ul className="space-y-1 text-xs text-muted-foreground">
          <li className="flex items-start gap-2">
            <div className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0" />
            <span>点击行号可设置/取消断点</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0" />
            <span>使用单步执行观察程序流程</span>
          </li>
          <li className="flex items-start gap-2">
            <div className="w-1 h-1 bg-muted-foreground rounded-full mt-2 flex-shrink-0" />
            <span>观察右侧寄存器状态变化</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

const ControlPanel: React.FC<ControlPanelProps> = ({
  error,
  result,
  simulatorState,
  isRunning,
  progress,
  currentInstruction,
  className
}) => {
  return (
    <Card className={cn("h-full overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Terminal className="w-4 h-4" />
          仿真控制台
        </CardTitle>
      </CardHeader>
      <CardContent className="h-[calc(100%-3.5rem)] overflow-hidden">
        <Tabs defaultValue="diagnostics" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-2 flex-none">
            <TabsTrigger value="diagnostics">智能诊断</TabsTrigger>
            <TabsTrigger value="progress">执行状态</TabsTrigger>
          </TabsList>
          
          <TabsContent value="diagnostics" className="mt-4 h-[calc(100%-4rem)] overflow-auto">
            <SmartDiagnostics 
              fault={error || ''}
              result={result}
              simulatorState={simulatorState}
            />
          </TabsContent>
          
          <TabsContent value="progress" className="mt-4 h-[calc(100%-4rem)] overflow-auto">
            <ExecutionProgress 
              isRunning={isRunning}
              progress={progress}
              currentInstruction={currentInstruction}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default ControlPanel;
export { SmartDiagnostics, ExecutionProgress };