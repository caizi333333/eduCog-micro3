import React, { useRef, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Code2, Play, SkipForward, RotateCcw, Save, CheckCircle2, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodeEditorProps {
  code: string;
  onCodeChange: (code: string) => void;
  breakpoints: number[];
  onBreakpointToggle: (line: number) => void;
  currentLine: number;
  isRunning: boolean;
  onRun: () => void;
  onStep: () => void;
  onReset: () => void;
  onSave?: (() => void) | undefined;
  onComplete?: (() => void) | undefined;
  selectedExperiment?: string | null;
  className?: string;
}

const CodeEditor: React.FC<CodeEditorProps> = ({
  code,
  onCodeChange,
  breakpoints,
  onBreakpointToggle,
  currentLine,
  isRunning,
  onRun,
  onStep,
  onReset,
  onSave,
  onComplete,
  selectedExperiment,
  className
}) => {
  const codeEditorRef = useRef<HTMLTextAreaElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleCodeScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  const handleBreakpointClick = (lineIndex: number) => {
    onBreakpointToggle(lineIndex);
  };

  const defaultCode = `; 8051汇编语言程序
; 选择一个实验模板开始，或手动编写代码

ORG 0000H
    LJMP MAIN

ORG 0030H  
MAIN:
    MOV A, #55H        ; 示例指令
    MOV P1, A          ; 输出到P1口
    SJMP MAIN          ; 无限循环

END`;

  return (
    <Card className={cn("flex flex-col h-full overflow-hidden", className)}>
      {/* 编辑器头部 - VS Code风格 */}
      <CardHeader className="pb-2 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-t-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
            </div>
            <div className="flex items-center gap-2 ml-4">
              <Code2 className="w-4 h-4" />
              <span className="text-sm font-medium">main.asm</span>
              <Badge variant="outline" className="text-xs">8051汇编</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>行 {code.split('\n').length}</span>
            <span>|</span>
            <span>断点 {breakpoints.length}</span>
          </div>
        </div>
      </CardHeader>

      {/* 代码编辑区域 */}
      <CardContent className="p-0 flex-1 min-h-0">
        <div className="relative h-full font-mono text-sm overflow-hidden">
          {/* 代码容器 - 包含行号和代码区域 */}
          <div className="absolute inset-0 flex">
            {/* 行号区域 - 固定宽度，跟随滚动 */}
            <div className="flex-none w-12 bg-muted/30 border-r overflow-hidden">
              <div 
                className="py-3 text-right text-muted-foreground/70 select-none" 
                style={{ transform: `translateY(${-scrollTop}px)` }}
              >
                {code.split('\n').map((_, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "h-[21px] leading-[21px] pr-2 relative cursor-pointer hover:bg-muted/50 transition-colors",
                      currentLine === i && "bg-blue-100 text-blue-600 font-bold",
                      breakpoints.includes(i) && "text-red-500"
                    )}
                    onClick={() => handleBreakpointClick(i)}
                    title={`行 ${i + 1}${breakpoints.includes(i) ? ' (断点)' : ''}`}
                  >
                    {breakpoints.includes(i) && (
                      <div className='absolute left-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-red-500 rounded-full'></div>
                    )}
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
            
            {/* 代码编辑区域 - 可滚动 */}
            <textarea
              ref={codeEditorRef}
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              onScroll={handleCodeScroll}
              className="flex-1 p-3 resize-none border-0 focus:outline-none bg-transparent overflow-auto"
              style={{ 
                lineHeight: '21px',
                fontFamily: 'ui-monospace, "SF Mono", "Monaco", "Inconsolata", "Roboto Mono", monospace'
              }}
              placeholder={defaultCode}
            />
          </div>
        </div>
      </CardContent>

      {/* 控制按钮区域 */}
      <div className="p-4 border-t bg-muted/20">
        <div className="space-y-3">
          {/* 基础控制按钮 */}
          <div className="grid grid-cols-3 gap-2">
            <Button 
              onClick={onRun} 
              disabled={!code.trim() || isRunning}
              className="flex items-center gap-2"
              size="sm"
            >
              <Play className="w-4 h-4" />
              执行
            </Button>
            <Button 
              onClick={onStep} 
              disabled={!code.trim()}
              variant="outline"
              className="flex items-center gap-2"
              size="sm"
            >
              <SkipForward className="w-4 h-4" />
              单步
            </Button>
            <Button 
              onClick={onReset}
              variant="outline"
              className="flex items-center gap-2"
              size="sm"
            >
              <RotateCcw className="w-4 h-4" />
              重置
            </Button>
          </div>
          
          {/* 实验相关按钮 */}
          {selectedExperiment && (onSave || onComplete) && (
            <div className="flex gap-2">
              {onSave && (
                <Button 
                  onClick={onSave}
                  disabled={!code.trim() || isRunning}
                  variant="outline"
                  className="flex-1 flex items-center gap-2"
                  size="sm"
                >
                  {isRunning ? (
                    <>
                      <Activity className="w-4 h-4 animate-spin" />
                      保存中...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      保存进度
                    </>
                  )}
                </Button>
              )}
              {onComplete && (
                <Button 
                  onClick={onComplete}
                  disabled={!code.trim() || isRunning}
                  className="flex-1 flex items-center gap-2"
                  size="sm"
                >
                  {isRunning ? (
                    <>
                      <Activity className="w-4 h-4 animate-spin" />
                      保存中...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      标记完成
                    </>
                  )}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default CodeEditor;