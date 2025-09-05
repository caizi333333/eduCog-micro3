// Core store types and interfaces
export interface User {
  id: string;
  email: string;
  username: string;
  name: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'GUEST';
  studentId?: string;
  teacherId?: string;
  class?: string;
  grade?: string;
  major?: string;
  department?: string;
  title?: string;
}

export interface UserStats {
  modules_completed: number;
  code_runs: number;
  debug_success: number;
  experiments_completed: number;
  daily_streak: number;
  perfect_quiz: number;
  speed_completion: number;
  night_study: number;
  morning_study: number;
  questions_answered: number;
  discussions_started: number;
  easter_egg_found: number;
  bugs_reported: number;
  continuous_hours: number;
}

export interface Achievement {
  achievementId: string;
  unlockedAt: Date;
  progress: number;
}

// UI State Types
export interface UIState {
  theme: 'light' | 'dark' | 'system';
  sidebarCollapsed: boolean;
  activeTab: string;
  notifications: Notification[];
  loading: Record<string, boolean>;
  errors: Record<string, string | null>;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  autoHide?: boolean;
  duration?: number;
}

// Learning Progress Types
export interface LearningProgress {
  completedModules: string[];
  currentModule: string | null;
  knowledgeMap: Record<string, KnowledgeNodeProgress>;
  learningPath: string[];
  lastActivityTime: number;
  sessionDuration: number;
  streakData: StreakData;
}

export interface KnowledgeNodeProgress {
  nodeId: string;
  completed: boolean;
  score: number;
  attempts: number;
  lastAttemptTime: number;
  mastery: 'beginner' | 'intermediate' | 'advanced' | 'expert';
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string;
  weeklyGoal: number;
  weeklyProgress: number;
}

// Quiz State Types
export interface QuizState {
  currentQuiz: Quiz | null;
  answers: Record<string, string>;
  currentQuestionIndex: number;
  results: QuizResults | null;
  savedProgress: Record<string, SavedQuizProgress>;
  performance: QuizPerformance;
}

export interface Quiz {
  id: string;
  title: string;
  questions: Question[];
  timeLimit?: number;
  passingScore: number;
}

export interface Question {
  id: string;
  type: 'multiple-choice' | 'code-completion' | 'true-false';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  knowledgeArea: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface QuizResults {
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  timeSpent: number;
  scorePerKnowledgeArea: Record<string, { correct: number; total: number; score: number }>;
  timestamp: number;
}

export interface SavedQuizProgress {
  quizId: string;
  answers: Record<string, string>;
  currentQuestionIndex: number;
  startTime: number;
}

export interface QuizPerformance {
  totalAttempts: number;
  averageScore: number;
  bestScore: number;
  improvementTrend: number[];
  weakAreas: string[];
  strongAreas: string[];
}

// Simulation State Types
export interface SimulationState {
  currentExperiment: Experiment | null;
  code: string;
  simulatorState: SimulatorState | null;
  isRunning: boolean;
  isPaused: boolean;
  breakpoints: number[];
  result: SimulationResult | null;
  error: string | null;
  experimentStatus: Record<string, ExperimentStatus>;
  history: SimulationHistory[];
}

export interface Experiment {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  estimatedTime: number;
  code: string;
  expectedOutput?: string;
  hints?: string[];
}

export interface SimulatorState {
  pc: number;
  registers: Record<string, number>;
  memory: Uint8Array;
  ports: Record<string, number>;
  flags: Record<string, boolean>;
  currentLine: number;
  cycleCount: number;
  executionTime: number;
}

export interface SimulationResult {
  success: boolean;
  output: string;
  executionTime: number;
  cyclesUsed: number;
  errors: string[];
  warnings: string[];
  memoryUsage: number;
  performance: {
    codeEfficiency: number;
    memoryEfficiency: number;
    timeEfficiency: number;
  };
}

export interface ExperimentStatus {
  completed: boolean;
  score: number;
  attempts: number;
  bestTime: number;
  lastAttemptTime: number;
}

export interface SimulationHistory {
  timestamp: number;
  experimentId: string;
  code: string;
  result: SimulationResult;
  timeSpent: number;
}

// Store persistence configuration
export interface PersistConfig {
  name: string;
  partialize?: (state: any) => any;
  version?: number;
  migrate?: (persistedState: any, version: number) => any;
  merge?: (persistedState: any, currentState: any) => any;
  skipHydration?: boolean;
}

// Store slices for modular organization
export type UserSlice = {
  user: User | null;
  userStats: UserStats | null;
  achievements: Achievement[];
  isAuthenticated: boolean;
  loading: boolean;
  lastFetchTime: number | null;
  
  // Actions
  setUser: (user: User | null) => void;
  setUserStats: (stats: UserStats) => void;
  setAchievements: (achievements: Achievement[]) => void;
  clearUserData: () => void;
  updateUserStats: (updates: Partial<UserStats>) => void;
  addAchievement: (achievement: Achievement) => void;
  shouldRefetch: () => boolean;
};

export type UISlice = {
  ui: UIState;
  
  // Actions
  setTheme: (theme: UIState['theme']) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setActiveTab: (tab: string) => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  markNotificationRead: (id: string) => void;
  clearAllNotifications: () => void;
  setLoading: (key: string, loading: boolean) => void;
  setError: (key: string, error: string | null) => void;
  clearErrors: () => void;
};

export type LearningSlice = {
  progress: LearningProgress;
  
  // Actions
  completeModule: (moduleId: string) => void;
  setCurrentModule: (moduleId: string | null) => void;
  updateKnowledgeNode: (nodeId: string, progress: Partial<KnowledgeNodeProgress>) => void;
  updateLearningPath: (path: string[]) => void;
  recordActivity: () => void;
  updateStreak: () => void;
  setWeeklyGoal: (goal: number) => void;
  resetProgress: () => void;
};

export type QuizSlice = {
  quiz: QuizState;
  
  // Actions
  setCurrentQuiz: (quiz: Quiz | null) => void;
  setAnswer: (questionId: string, answer: string) => void;
  setCurrentQuestionIndex: (index: number) => void;
  setResults: (results: QuizResults | null) => void;
  saveProgress: (quizId: string, progress: SavedQuizProgress) => void;
  loadProgress: (quizId: string) => SavedQuizProgress | null;
  clearSavedProgress: (quizId: string) => void;
  updatePerformance: (results: QuizResults) => void;
  resetQuiz: () => void;
};

export type SimulationSlice = {
  simulation: SimulationState;
  
  // Actions
  setCurrentExperiment: (experiment: Experiment | null) => void;
  setCode: (code: string) => void;
  setSimulatorState: (state: SimulatorState | null) => void;
  setRunning: (running: boolean) => void;
  setPaused: (paused: boolean) => void;
  addBreakpoint: (line: number) => void;
  removeBreakpoint: (line: number) => void;
  clearBreakpoints: () => void;
  setResult: (result: SimulationResult | null) => void;
  setError: (error: string | null) => void;
  updateExperimentStatus: (experimentId: string, status: Partial<ExperimentStatus>) => void;
  addToHistory: (entry: SimulationHistory) => void;
  clearHistory: () => void;
  resetSimulation: () => void;
};

// Performance Monitoring Types
export interface WebVital {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
  id: string;
  delta?: number;
}

export interface CustomMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

export interface BundleMetrics {
  totalSize: number;
  jsSize: number;
  cssSize: number;
  imageSize: number;
  chunkSizes: Record<string, number>;
  loadTimes: Record<string, number>;
  timestamp: number;
}

export interface APIPerformanceMetric {
  endpoint: string;
  method: string;
  responseTime: number;
  status: number;
  timestamp: number;
  success: boolean;
}

export interface ComponentPerformanceMetric {
  componentName: string;
  mountTime: number;
  renderTime: number;
  updateTime?: number;
  unmountTime?: number;
  timestamp: number;
}

export interface PerformanceState {
  webVitals: WebVital[];
  customMetrics: CustomMetric[];
  bundleMetrics: BundleMetrics[];
  apiMetrics: APIPerformanceMetric[];
  componentMetrics: ComponentPerformanceMetric[];
  performanceScore: number;
  thresholds: PerformanceThresholds;
  regressions: PerformanceRegression[];
  isMonitoringActive: boolean;
  lastAnalysis: number;
}

export interface PerformanceThresholds {
  lcp: { good: number; poor: number };
  fid: { good: number; poor: number };
  cls: { good: number; poor: number };
  fcp: { good: number; poor: number };
  ttfb: { good: number; poor: number };
  inp: { good: number; poor: number };
  bundleSize: { warning: number; error: number };
  apiResponseTime: { warning: number; error: number };
}

export interface PerformanceRegression {
  metric: string;
  previousValue: number;
  currentValue: number;
  regression: number;
  severity: 'low' | 'medium' | 'high';
  timestamp: number;
  resolved: boolean;
}

export type PerformanceSlice = {
  performance: PerformanceState;
  
  // Actions
  recordWebVital: (vital: WebVital) => void;
  recordCustomMetric: (metric: CustomMetric) => void;
  recordBundleMetrics: (metrics: BundleMetrics) => void;
  recordAPIMetric: (metric: APIPerformanceMetric) => void;
  recordComponentMetric: (metric: ComponentPerformanceMetric) => void;
  updatePerformanceScore: () => void;
  detectRegressions: () => void;
  markRegressionResolved: (regressionIndex: number) => void;
  setMonitoringActive: (active: boolean) => void;
  clearOldMetrics: (olderThanHours: number) => void;
  exportPerformanceData: () => string;
  resetPerformanceData: () => void;
};

// Combined store type
export type AppStore = UserSlice & UISlice & LearningSlice & QuizSlice & SimulationSlice & PerformanceSlice;