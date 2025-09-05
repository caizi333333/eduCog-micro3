'use client';

import { useEffect, useState } from 'react';
import { useTrackProgress } from '@/hooks/useTrackProgress';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Clock, CheckCircle, Save, BookOpen, ClipboardCheck, PenTool, Bookmark, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getMissingRequirements } from '@/lib/learning-completion';
import { NoteTaking } from '@/components/ui/note-taking';
import { SimpleProgressIndicator } from '@/components/ui/progress-indicator-legacy';

interface LearningModuleWithProgressProps {
  moduleId: string;
  chapterId: string;
  pathId?: string;
  children: React.ReactNode;
  className?: string;
  totalExercises?: number;
  onQuizClick?: () => void;
  onExerciseClick?: () => void;
  onNotesClick?: () => void;
}

export function LearningModuleWithProgress({
  moduleId,
  chapterId,
  pathId,
  children,
  className,
  totalExercises = 0,
  onQuizClick,
  onExerciseClick,
  onNotesClick,
}: LearningModuleWithProgressProps) {
  const [showRequirements, setShowRequirements] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [completionData, setCompletionData] = useState<any>(null);
  const [hasNotes, setHasNotes] = useState(false);
  const {
    isSaving,
    lastSaved,
    totalTimeSpent,
    progress,
    error,
    forceSync,
    responseData,
  } = useTrackProgress({
    moduleId,
    chapterId,
    pathId,
    metadata: {
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'SSR',
      screenResolution: typeof window !== 'undefined' ? `${window.screen.width}x${window.screen.height}` : 'Unknown',
    },
    autoSaveInterval: 30000, // Save every 30 seconds
    minReadingTime: 5000, // Minimum 5 seconds to count as reading
    totalExercises,
  });

  // Update completion data when response changes
  useEffect(() => {
    if (responseData) {
      setCompletionData(responseData);
    }
  }, [responseData]);

  // Format time spent for display
  const formatTimeSpent = (milliseconds: number) => {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}小时${minutes % 60}分钟`;
    } else if (minutes > 0) {
      return `${minutes}分钟${seconds % 60}秒`;
    } else {
      return `${seconds}秒`;
    }
  };

  // Handle manual save/complete
  const handleComplete = async () => {
    try {
      await forceSync();
    } catch (error) {
      console.error('Failed to mark as complete:', error);
    }
  };

  return (
    <div className={cn("relative", className)}>
      {/* Progress Tracking Status Bar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Completion Progress */}
              <div className="flex items-center gap-2">
                <Progress value={Math.max(0, Math.min(100, completionData?.actualCompletion || progress || 0))} className="w-32 h-2" />
                <span className="text-sm text-muted-foreground">{Math.round(completionData?.actualCompletion || progress || 0)}%</span>
              </div>

              {/* Time Spent */}
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{formatTimeSpent(totalTimeSpent)}</span>
              </div>

              {/* Completion Requirements Toggle */}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowRequirements(!showRequirements)}
                className="gap-1"
              >
                <AlertCircle className="w-4 h-4" />
                学习要求
              </Button>
            </div>

            <div className="flex items-center gap-3">
              {/* Save Status */}
              <SimpleProgressIndicator
                isSaving={isSaving}
                lastSaved={lastSaved}
                error={error}
              />

              {/* Complete Button */}
              {progress < 100 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleComplete}
                  disabled={isSaving}
                >
                  标记为完成
                </Button>
              )}

              {progress >= 100 && (
                <Badge className="gap-1" variant="default">
                  <CheckCircle className="w-4 h-4" />
                  已完成
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <Progress value={Math.max(0, Math.min(100, completionData?.actualCompletion || progress || 0))} className="h-1 rounded-none" />
      </div>

      {/* Completion Requirements Panel */}
      {showRequirements && (
        <div className="sticky top-[65px] z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
          <Card className="container mx-auto px-4 py-4 my-2">
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">完成本章节需要：</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Reading Progress */}
                <div className="flex items-center gap-2">
                  <BookOpen className={cn("w-4 h-4", progress >= 90 ? "text-green-500" : "text-muted-foreground")} />
                  <span className="text-sm">阅读进度达到 90%</span>
                  {progress >= 90 && <CheckCircle className="w-4 h-4 text-green-500 ml-auto" />}
                </div>

                {/* Minimum Time */}
                <div className="flex items-center gap-2">
                  <Clock className={cn("w-4 h-4", totalTimeSpent >= 300000 ? "text-green-500" : "text-muted-foreground")} />
                  <span className="text-sm">学习时间达到 5 分钟</span>
                  {totalTimeSpent >= 300000 && <CheckCircle className="w-4 h-4 text-green-500 ml-auto" />}
                </div>

                {/* Quiz Completion */}
                <div className="flex items-center gap-2">
                  <ClipboardCheck className={cn("w-4 h-4", completionData?.completionCriteria?.quizCompleted ? "text-green-500" : "text-muted-foreground")} />
                  <span className="text-sm">完成章节测验（60分以上）</span>
                  {completionData?.completionCriteria?.quizCompleted && <CheckCircle className="w-4 h-4 text-green-500 ml-auto" />}
                  {!completionData?.completionCriteria?.quizCompleted && onQuizClick && (
                    <Button size="sm" variant="link" onClick={onQuizClick} className="ml-auto p-0 h-auto">
                      去测验
                    </Button>
                  )}
                </div>

                {/* Exercises */}
                {totalExercises > 0 && (
                  <div className="flex items-center gap-2">
                    <PenTool className={cn("w-4 h-4", (completionData?.completionCriteria?.exercisesCompleted || 0) >= totalExercises * 0.8 ? "text-green-500" : "text-muted-foreground")} />
                    <span className="text-sm">完成 80% 的练习题</span>
                    {(completionData?.completionCriteria?.exercisesCompleted || 0) >= totalExercises * 0.8 && <CheckCircle className="w-4 h-4 text-green-500 ml-auto" />}
                    {(completionData?.completionCriteria?.exercisesCompleted || 0) < totalExercises * 0.8 && onExerciseClick && (
                      <Button size="sm" variant="link" onClick={onExerciseClick} className="ml-auto p-0 h-auto">
                        去练习
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {/* Missing Requirements */}
              {completionData?.completionCriteria && !completionData?.isCompleted && (
                <div className="pt-2 border-t">
                  <p className="text-sm text-muted-foreground">
                    {getMissingRequirements(completionData.completionCriteria).join('，')}
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-3">
            {children}
          </div>
          
          {/* Side Panel for Notes */}
          <div className="lg:col-span-1">
            <div className="sticky top-20">
              <NoteTaking
                moduleId={moduleId}
                chapterId={chapterId}
                onNotesUpdate={(hasNotes) => {
                  setHasNotes(hasNotes);
                  // Trigger progress update when notes are added/removed
                  if (hasNotes !== completionData?.completionCriteria?.hasNotes) {
                    forceSync(false); // Just sync, don't force complete
                  }
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Example usage in a learning page:
/*
import { LearningModuleWithProgress } from '@/components/LearningModuleWithProgress';

export default function LearningPage() {
  return (
    <LearningModuleWithProgress
      moduleId="module-1"
      chapterId="chapter-1"
      pathId="path-123"
    >
      <article className="prose prose-gray dark:prose-invert max-w-none">
        <h1>Chapter 1: Introduction to Microprocessors</h1>
        <p>Your learning content goes here...</p>
        // ... rest of your content
      </article>
    </LearningModuleWithProgress>
  );
}
*/