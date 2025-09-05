import { StateCreator } from 'zustand';
import { AppStore, UIState, UISlice, Notification } from '../types';

const initialUIState: UIState = {
  theme: 'system',
  sidebarCollapsed: false,
  activeTab: '',
  notifications: [],
  loading: {},
  errors: {},
};

let notificationIdCounter = 0;

export const createUISlice: StateCreator<AppStore, [], [], UISlice> = (set, get) => ({
  ui: initialUIState,

  setTheme: (theme: UIState['theme']) => set((state) => ({
    ui: { ...state.ui, theme },
  })),

  toggleSidebar: () => set((state) => ({
    ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed },
  })),

  setSidebarCollapsed: (collapsed: boolean) => set((state) => ({
    ui: { ...state.ui, sidebarCollapsed: collapsed },
  })),

  setActiveTab: (tab: string) => set((state) => ({
    ui: { ...state.ui, activeTab: tab },
  })),

  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => set((state) => {
    const newNotification: Notification = {
      ...notification,
      id: `notification-${++notificationIdCounter}`,
      timestamp: Date.now(),
      read: false,
    };

    return {
      ui: {
        ...state.ui,
        notifications: [newNotification, ...state.ui.notifications],
      },
    };
  }),

  removeNotification: (id: string) => set((state) => ({
    ui: {
      ...state.ui,
      notifications: state.ui.notifications.filter(n => n.id !== id),
    },
  })),

  markNotificationRead: (id: string) => set((state) => ({
    ui: {
      ...state.ui,
      notifications: state.ui.notifications.map(n =>
        n.id === id ? { ...n, read: true } : n
      ),
    },
  })),

  clearAllNotifications: () => set((state) => ({
    ui: { ...state.ui, notifications: [] },
  })),

  setLoading: (key: string, loading: boolean) => set((state) => {
    // 确保state存在且有效
    if (!state || typeof state !== 'object') {
      console.warn('Invalid state in setLoading:', state);
      return { ui: { ...initialUIState, loading: loading ? { [key]: true } : {} } };
    }
    
    const safeUI = state.ui || initialUIState;
    const currentLoading = safeUI.loading || {};
    
    // 更严格的类型检查
    const safeCurrentLoading = (currentLoading && 
      typeof currentLoading === 'object' && 
      currentLoading !== null && 
      !Array.isArray(currentLoading)) ? currentLoading : {};
    
    if (loading) {
      return {
        ui: {
          ...safeUI,
          loading: { ...safeCurrentLoading, [key]: true },
        },
      };
    } else {
      // 更安全的Object.entries调用
      try {
        const loadingObj = safeCurrentLoading;
        if (!loadingObj || typeof loadingObj !== 'object' || Array.isArray(loadingObj)) {
          return {
            ui: {
              ...safeUI,
              loading: {},
            },
          };
        }
        
        const { [key]: removed, ...remainingLoading } = loadingObj;
        return {
          ui: {
            ...safeUI,
            loading: remainingLoading,
          },
        };
      } catch (error) {
        console.warn('Error in setLoading:', error);
        return {
          ui: {
            ...safeUI,
            loading: {},
          },
        };
      }
    }
  }),

  setError: (key: string, error: string | null) => set((state) => {
    // 确保state存在且有效
    if (!state || typeof state !== 'object') {
      console.warn('Invalid state in setError:', state);
      return { ui: { ...initialUIState, errors: error ? { [key]: error } : {} } };
    }
    
    const safeUI = state.ui || initialUIState;
    const currentErrors = safeUI.errors || {};
    
    // 更严格的类型检查
    const safeCurrentErrors = (currentErrors && 
      typeof currentErrors === 'object' && 
      currentErrors !== null && 
      !Array.isArray(currentErrors)) ? currentErrors : {};
    
    if (error) {
      return {
        ui: {
          ...safeUI,
          errors: { ...safeCurrentErrors, [key]: error },
        },
      };
    } else {
      // 更安全的对象操作
      try {
        const errorsObj = safeCurrentErrors;
        if (!errorsObj || typeof errorsObj !== 'object' || Array.isArray(errorsObj)) {
          return {
            ui: {
              ...safeUI,
              errors: {},
            },
          };
        }
        
        const { [key]: removed, ...remainingErrors } = errorsObj;
        return {
          ui: {
            ...safeUI,
            errors: remainingErrors,
          },
        };
      } catch (error) {
        console.warn('Error in setError:', error);
        return {
          ui: {
            ...safeUI,
            errors: {},
          },
        };
      }
    }
  }),

  clearErrors: () => set((state) => ({
    ui: { ...state.ui, errors: {} },
  })),
});