import { StateCreator } from 'zustand';
import { AppStore, SimulationState, SimulationSlice, Experiment, SimulatorState, SimulationResult, ExperimentStatus, SimulationHistory } from '../types';

const initialSimulationState: SimulationState = {
  currentExperiment: null,
  code: '',
  simulatorState: null,
  isRunning: false,
  isPaused: false,
  breakpoints: [],
  result: null,
  error: null,
  experimentStatus: {},
  history: [],
};

export const createSimulationSlice: StateCreator<AppStore, [], [], SimulationSlice> = (set, get) => ({
  simulation: initialSimulationState,

  setCurrentExperiment: (experiment: Experiment | null) => set((state) => ({
    simulation: {
      ...state.simulation,
      currentExperiment: experiment,
      code: experiment?.code || '',
      result: null,
      error: null,
      simulatorState: null,
    },
  })),

  setCode: (code: string) => set((state) => ({
    simulation: {
      ...state.simulation,
      code,
    },
  })),

  setSimulatorState: (simulatorState: SimulatorState | null) => set((state) => ({
    simulation: {
      ...state.simulation,
      simulatorState,
    },
  })),

  setRunning: (running: boolean) => set((state) => ({
    simulation: {
      ...state.simulation,
      isRunning: running,
      isPaused: running ? state.simulation.isPaused : false,
    },
  })),

  setPaused: (paused: boolean) => set((state) => ({
    simulation: {
      ...state.simulation,
      isPaused: paused,
    },
  })),

  addBreakpoint: (line: number) => set((state) => {
    if (state.simulation.breakpoints.includes(line)) {
      return state; // Already exists
    }
    
    return {
      simulation: {
        ...state.simulation,
        breakpoints: [...state.simulation.breakpoints, line].sort((a, b) => a - b),
      },
    };
  }),

  removeBreakpoint: (line: number) => set((state) => ({
    simulation: {
      ...state.simulation,
      breakpoints: state.simulation.breakpoints.filter(bp => bp !== line),
    },
  })),

  clearBreakpoints: () => set((state) => ({
    simulation: {
      ...state.simulation,
      breakpoints: [],
    },
  })),

  setResult: (result: SimulationResult | null) => set((state) => ({
    simulation: {
      ...state.simulation,
      result,
      error: result?.success === false ? result.errors.join('\n') : null,
    },
  })),

  setError: (error: string | null) => set((state) => ({
    simulation: {
      ...state.simulation,
      error,
    },
  })),

  updateExperimentStatus: (experimentId: string, status: Partial<ExperimentStatus>) => set((state) => {
    const existingStatus = state.simulation.experimentStatus[experimentId];
    const updatedStatus: ExperimentStatus = {
      ...existingStatus,
      completed: false,
      score: 0,
      attempts: 0,
      bestTime: Infinity,
      lastAttemptTime: Date.now(),
      ...status,
    };

    // Update best time if this attempt was better
    if (status.score !== undefined && updatedStatus.score > (existingStatus?.score || 0)) {
      updatedStatus.bestTime = Math.min(updatedStatus.bestTime, updatedStatus.lastAttemptTime);
    }

    return {
      simulation: {
        ...state.simulation,
        experimentStatus: {
          ...state.simulation.experimentStatus,
          [experimentId]: updatedStatus,
        },
      },
    };
  }),

  addToHistory: (entry: SimulationHistory) => set((state) => ({
    simulation: {
      ...state.simulation,
      history: [entry, ...state.simulation.history].slice(0, 50), // Keep last 50 entries
    },
  })),

  clearHistory: () => set((state) => ({
    simulation: {
      ...state.simulation,
      history: [],
    },
  })),

  resetSimulation: () => set((state) => ({
    simulation: {
      ...state.simulation,
      simulatorState: null,
      isRunning: false,
      isPaused: false,
      result: null,
      error: null,
      breakpoints: [],
    },
  })),
});