'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  Settings, 
  BookOpen, 
  Trophy, 
  Code, 
  Zap,
  Sun,
  Moon,
  Monitor
} from 'lucide-react';

import {
  useUser,
  useUserActions,
  useUI,
  useUIActions,
  useLearningProgress,
  useLearningActions,
  useQuizState,
  useQuizActions,
  useSimulationState,
  useSimulationActions,
  useNotifications
} from '@/stores';
import { useNotify } from '@/components/notification/NotificationCenter';

export function StoreDemo() {
  const user = useUser();
  const userActions = useUserActions();
  const ui = useUI();
  const uiActions = useUIActions();
  const learningProgress = useLearningProgress();
  const learningActions = useLearningActions();
  const quizState = useQuizState();
  const quizActions = useQuizActions();
  const simulationState = useSimulationState();
  const simulationActions = useSimulationActions();
  const notify = useNotify();
  const notifications = useNotifications();

  const handleDemoUser = () => {
    userActions.setUser({
      id: 'demo-user',
      email: 'demo@educog.com',
      username: 'demouser',
      name: 'Demo User',
      role: 'STUDENT',
    });

    userActions.setUserStats({
      modules_completed: 5,
      code_runs: 23,
      debug_success: 18,
      experiments_completed: 7,
      daily_streak: 3,
      perfect_quiz: 2,
      speed_completion: 1,
      night_study: 2,
      morning_study: 8,
      questions_answered: 45,
      discussions_started: 3,
      easter_egg_found: 1,
      bugs_reported: 2,
      continuous_hours: 180,
    });

    notify.success(
      'Demo User Created',
      'Sample user data has been loaded into the store',
      { autoHide: true, duration: 3000 }
    );
  };

  const handleDemoLearning = () => {
    learningActions.completeModule('intro-to-8051');
    learningActions.completeModule('memory-management');
    learningActions.setCurrentModule('interrupts-timers');
    
    learningActions.updateKnowledgeNode('node-registers', {
      completed: true,
      score: 0.92,
      mastery: 'advanced',
    });

    learningActions.updateKnowledgeNode('node-addressing', {
      completed: true,
      score: 0.78,
      mastery: 'intermediate',
    });

    learningActions.updateStreak();

    notify.info(
      'Learning Progress Updated',
      'Sample learning data has been added',
      { autoHide: true, duration: 3000 }
    );
  };

  const handleDemoSimulation = () => {
    simulationActions.addBreakpoint(10);
    simulationActions.addBreakpoint(15);
    simulationActions.addBreakpoint(25);
    
    simulationActions.updateExperimentStatus('led-blink', {
      completed: true,
      score: 85,
      attempts: 3,
    });

    simulationActions.updateExperimentStatus('seven-segment', {
      completed: false,
      score: 60,
      attempts: 2,
    });

    notify.warning(
      'Simulation State Updated',
      'Breakpoints and experiment status have been set',
      { autoHide: true, duration: 3000 }
    );
  };

  const handleThemeToggle = () => {
    const themes: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
    const currentIndex = themes.indexOf(ui.theme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];
    uiActions.setTheme(nextTheme);

    const themeIcons = { light: '☀️', dark: '🌙', system: '💻' };
    notify.info(
      'Theme Changed',
      `Switched to ${nextTheme} theme ${themeIcons[nextTheme]}`,
      { autoHide: true, duration: 2000 }
    );
  };

  const getThemeIcon = () => {
    switch (ui.theme) {
      case 'light': return <Sun className="h-4 w-4" />;
      case 'dark': return <Moon className="h-4 w-4" />;
      default: return <Monitor className="h-4 w-4" />;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
      {/* User Store Demo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            User Store
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm">
            <Label className="font-medium">Status:</Label>
            <Badge variant={user.isAuthenticated ? 'default' : 'secondary'} className="ml-2">
              {user.isAuthenticated ? 'Authenticated' : 'Guest'}
            </Badge>
          </div>
          
          {user.user && (
            <div className="space-y-2 text-sm">
              <p><strong>Name:</strong> {user.user.name}</p>
              <p><strong>Email:</strong> {user.user.email}</p>
              <p><strong>Role:</strong> {user.user.role}</p>
            </div>
          )}

          {user.userStats && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>Modules: {user.userStats.modules_completed}</div>
              <div>Streak: {user.userStats.daily_streak}</div>
              <div>Code Runs: {user.userStats.code_runs}</div>
              <div>Quiz Perfect: {user.userStats.perfect_quiz}</div>
            </div>
          )}

          <Button onClick={handleDemoUser} size="sm" className="w-full">
            Load Demo User
          </Button>
          
          <Button 
            onClick={() => userActions.clearUserData()} 
            variant="outline" 
            size="sm" 
            className="w-full"
          >
            Clear Data
          </Button>
        </CardContent>
      </Card>

      {/* UI Store Demo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            UI Store
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-sm">Theme:</Label>
            <Button onClick={handleThemeToggle} size="sm" variant="outline">
              {getThemeIcon()}
              {ui.theme}
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <Label className="text-sm">Sidebar:</Label>
            <Button 
              onClick={() => uiActions.toggleSidebar()} 
              size="sm" 
              variant="outline"
            >
              {ui.sidebarCollapsed ? 'Collapsed' : 'Expanded'}
            </Button>
          </div>

          <div className="text-sm">
            <Label className="font-medium">Notifications:</Label>
            <span className="ml-2 text-muted-foreground">
              {ui.notifications.length} active
            </span>
          </div>

          <div className="space-y-2">
            <Button 
              onClick={() => notify.success('Success!', 'This is a success notification')}
              size="sm" 
              className="w-full"
            >
              Test Notification
            </Button>
            
            <Button 
              onClick={() => uiActions.clearAllNotifications()}
              variant="outline"
              size="sm" 
              className="w-full"
            >
              Clear Notifications
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Learning Progress Store Demo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Learning Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm">
            <Label className="font-medium">Completed Modules:</Label>
            <Badge variant="secondary" className="ml-2">
              {learningProgress.completedModules.length}
            </Badge>
          </div>

          {learningProgress.currentModule && (
            <div className="text-sm">
              <Label className="font-medium">Current:</Label>
              <p className="text-muted-foreground">{learningProgress.currentModule}</p>
            </div>
          )}

          <div className="text-sm">
            <Label className="font-medium">Streak:</Label>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline">
                {learningProgress.streakData.currentStreak} days
              </Badge>
              <Badge variant="secondary">
                Best: {learningProgress.streakData.longestStreak}
              </Badge>
            </div>
          </div>

          <div className="text-sm">
            <Label className="font-medium">Knowledge Nodes:</Label>
            <div className="mt-2 space-y-1">
              {Object.entries(learningProgress.knowledgeMap).map(([nodeId, node]) => (
                <div key={nodeId} className="flex justify-between text-xs">
                  <span>{nodeId}</span>
                  <Badge variant={node.completed ? 'default' : 'secondary'}>
                    {node.mastery}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <Button onClick={handleDemoLearning} size="sm" className="w-full">
            Load Demo Progress
          </Button>
        </CardContent>
      </Card>

      {/* Quiz Store Demo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Quiz Store
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm">
            <Label className="font-medium">Performance:</Label>
            <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
              <div>Attempts: {quizState.performance.totalAttempts}</div>
              <div>Average: {quizState.performance.averageScore.toFixed(1)}%</div>
              <div>Best: {quizState.performance.bestScore}%</div>
              <div>Trend: {quizState.performance.improvementTrend.length} scores</div>
            </div>
          </div>

          <div className="text-sm">
            <Label className="font-medium">Saved Progress:</Label>
            <Badge variant="secondary" className="ml-2">
              {Object.keys(quizState.savedProgress).length} quizzes
            </Badge>
          </div>

          <div className="space-y-2">
            <Button 
              onClick={() => {
                quizActions.setCurrentQuiz({
                  id: 'demo-quiz',
                  title: 'Demo Quiz',
                  questions: [],
                  passingScore: 0.7,
                });
                quizActions.setAnswer('q1', 'answer1');
                quizActions.setCurrentQuestionIndex(1);
              }}
              size="sm" 
              className="w-full"
            >
              Start Demo Quiz
            </Button>
            
            <Button 
              onClick={() => quizActions.resetQuiz()}
              variant="outline"
              size="sm" 
              className="w-full"
            >
              Reset Quiz
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Simulation Store Demo */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Code className="h-5 w-5" />
            Simulation Store
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <Label>Status:</Label>
            <div className="flex gap-2">
              <Badge variant={simulationState.isRunning ? 'default' : 'secondary'}>
                {simulationState.isRunning ? 'Running' : 'Stopped'}
              </Badge>
              {simulationState.isPaused && (
                <Badge variant="outline">Paused</Badge>
              )}
            </div>
          </div>

          <div className="text-sm">
            <Label className="font-medium">Breakpoints:</Label>
            <div className="flex flex-wrap gap-1 mt-2">
              {simulationState.breakpoints.map(bp => (
                <Badge key={bp} variant="outline" className="text-xs">
                  Line {bp}
                </Badge>
              ))}
            </div>
          </div>

          <div className="text-sm">
            <Label className="font-medium">Experiments:</Label>
            <div className="mt-2 space-y-1">
              {Object.entries(simulationState.experimentStatus).map(([expId, status]) => (
                <div key={expId} className="flex justify-between text-xs">
                  <span>{expId}</span>
                  <div className="flex gap-1">
                    <Badge variant={status.completed ? 'default' : 'secondary'}>
                      {status.score}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Button onClick={handleDemoSimulation} size="sm" className="w-full">
              Load Demo Simulation
            </Button>
            
            <Button 
              onClick={() => {
                simulationActions.clearBreakpoints();
                simulationActions.resetSimulation();
              }}
              variant="outline"
              size="sm" 
              className="w-full"
            >
              Reset Simulation
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Performance Monitor */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Store Performance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm">
            <Label className="font-medium">Features:</Label>
            <ul className="list-disc list-inside text-xs text-muted-foreground mt-2 space-y-1">
              <li>Optimized selectors prevent unnecessary re-renders</li>
              <li>Persistent storage with localStorage</li>
              <li>Type-safe throughout with TypeScript</li>
              <li>Modular slice architecture</li>
              <li>DevTools integration in development</li>
            </ul>
          </div>

          <Separator />

          <div className="text-xs text-muted-foreground">
            <p>This demo showcases the unified Zustand store architecture that consolidates all state management across the EduCog application.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}