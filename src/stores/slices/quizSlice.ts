import { StateCreator } from 'zustand';
import { AppStore, QuizState, QuizSlice, Quiz, QuizResults, SavedQuizProgress } from '../types';

const initialQuizState: QuizState = {
  currentQuiz: null,
  answers: {},
  currentQuestionIndex: 0,
  results: null,
  savedProgress: {},
  performance: {
    totalAttempts: 0,
    averageScore: 0,
    bestScore: 0,
    improvementTrend: [],
    weakAreas: [],
    strongAreas: [],
  },
};

export const createQuizSlice: StateCreator<AppStore, [], [], QuizSlice> = (set, get) => ({
  quiz: initialQuizState,

  setCurrentQuiz: (quiz: Quiz | null) => set((state) => ({
    quiz: {
      ...state.quiz,
      currentQuiz: quiz,
      answers: {}, // Reset answers when starting a new quiz
      currentQuestionIndex: 0,
      results: null,
    },
  })),

  setAnswer: (questionId: string, answer: string) => set((state) => ({
    quiz: {
      ...state.quiz,
      answers: {
        ...state.quiz.answers,
        [questionId]: answer,
      },
    },
  })),

  setCurrentQuestionIndex: (index: number) => set((state) => ({
    quiz: {
      ...state.quiz,
      currentQuestionIndex: Math.max(0, index),
    },
  })),

  setResults: (results: QuizResults | null) => set((state) => ({
    quiz: {
      ...state.quiz,
      results,
    },
  })),

  saveProgress: (quizId: string, progress: SavedQuizProgress) => set((state) => ({
    quiz: {
      ...state.quiz,
      savedProgress: {
        ...state.quiz.savedProgress,
        [quizId]: progress,
      },
    },
  })),

  loadProgress: (quizId: string) => {
    const { quiz } = get();
    return quiz.savedProgress[quizId] || null;
  },

  clearSavedProgress: (quizId: string) => set((state) => {
    const { [quizId]: removed, ...remainingProgress } = state.quiz.savedProgress;
    return {
      quiz: {
        ...state.quiz,
        savedProgress: remainingProgress,
      },
    };
  }),

  updatePerformance: (results: QuizResults) => set((state) => {
    const { performance } = state.quiz;
    const newTotalAttempts = performance.totalAttempts + 1;
    
    // Calculate new average score
    const newAverageScore = (
      (performance.averageScore * performance.totalAttempts + results.score) 
      / newTotalAttempts
    );

    // Update improvement trend (keep last 10 scores)
    const newTrend = [...performance.improvementTrend, results.score].slice(-10);

    // Identify weak and strong areas based on knowledge area performance
    const areas = Object.entries(results.scorePerKnowledgeArea);
    const weakAreas = areas
      .filter(([, data]) => data.score < 0.7) // Less than 70%
      .map(([area]) => area);
    
    const strongAreas = areas
      .filter(([, data]) => data.score >= 0.85) // 85% or higher
      .map(([area]) => area);

    return {
      quiz: {
        ...state.quiz,
        performance: {
          totalAttempts: newTotalAttempts,
          averageScore: newAverageScore,
          bestScore: Math.max(performance.bestScore, results.score),
          improvementTrend: newTrend,
          weakAreas: Array.from(new Set([...performance.weakAreas, ...weakAreas])),
          strongAreas: Array.from(new Set([...performance.strongAreas, ...strongAreas])),
        },
      },
    };
  }),

  resetQuiz: () => set((state) => ({
    quiz: {
      ...state.quiz,
      currentQuiz: null,
      answers: {},
      currentQuestionIndex: 0,
      results: null,
      // Keep savedProgress and performance data
    },
  })),
});