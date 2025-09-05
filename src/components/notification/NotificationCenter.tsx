'use client';

import React, { useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';
import { useNotifications, useUIActions } from '@/stores';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const iconMap = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const colorMap = {
  success: 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950',
  error: 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950',
  warning: 'border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950',
  info: 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950',
};

const textColorMap = {
  success: 'text-green-800 dark:text-green-200',
  error: 'text-red-800 dark:text-red-200',
  warning: 'text-orange-800 dark:text-orange-200',
  info: 'text-blue-800 dark:text-blue-200',
};

export function NotificationCenter({ maxVisible = 5 }: { maxVisible?: number }) {
  const notifications = useNotifications();
  const { removeNotification, markNotificationRead } = useUIActions();

  // Auto-remove notifications with autoHide
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    notifications.forEach(notification => {
      if (notification.autoHide && !notification.read) {
        const duration = notification.duration || 5000;
        const timer = setTimeout(() => {
          removeNotification(notification.id);
        }, duration);
        timers.push(timer);
      }
    });

    return () => {
      timers.forEach(timer => clearTimeout(timer));
    };
  }, [notifications, removeNotification]);

  const handleDismiss = useCallback((id: string) => {
    markNotificationRead(id);
    setTimeout(() => removeNotification(id), 150);
  }, [markNotificationRead, removeNotification]);

  // Show only the most recent notifications
  const visibleNotifications = notifications.slice(0, maxVisible);

  if (visibleNotifications.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      <AnimatePresence>
        {visibleNotifications.map((notification) => {
          const Icon = iconMap[notification.type];
          
          return (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: 300, scale: 0.3 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.15 } }}
              className={cn(
                "rounded-lg border p-4 shadow-lg backdrop-blur-sm",
                colorMap[notification.type],
                "relative overflow-hidden"
              )}
            >
              <div className="flex items-start gap-3">
                <Icon className={cn("h-5 w-5 flex-shrink-0 mt-0.5", textColorMap[notification.type])} />
                
                <div className="flex-1 min-w-0">
                  <h4 className={cn("font-semibold text-sm", textColorMap[notification.type])}>
                    {notification.title}
                  </h4>
                  <p className={cn("text-sm mt-1 opacity-90", textColorMap[notification.type])}>
                    {notification.message}
                  </p>
                  
                  <div className="flex items-center justify-between mt-2">
                    <span className={cn("text-xs opacity-75", textColorMap[notification.type])}>
                      {new Date(notification.timestamp).toLocaleTimeString()}
                    </span>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDismiss(notification.id)}
                      className={cn(
                        "h-6 w-6 p-0 opacity-70 hover:opacity-100",
                        textColorMap[notification.type]
                      )}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Progress bar for auto-hide notifications */}
              {notification.autoHide && !notification.read && (
                <motion.div
                  className="absolute bottom-0 left-0 h-1 bg-current opacity-30"
                  initial={{ width: '100%' }}
                  animate={{ width: '0%' }}
                  transition={{ 
                    duration: (notification.duration || 5000) / 1000, 
                    ease: 'linear' 
                  }}
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// Helper hook for easy notification usage
export function useNotify() {
  const { addNotification } = useUIActions();

  return {
    success: (title: string, message: string, options?: { autoHide?: boolean; duration?: number }) =>
      addNotification({ type: 'success', title, message, read: false, ...options }),
      
    error: (title: string, message: string, options?: { autoHide?: boolean; duration?: number }) =>
      addNotification({ type: 'error', title, message, read: false, ...options }),
      
    warning: (title: string, message: string, options?: { autoHide?: boolean; duration?: number }) =>
      addNotification({ type: 'warning', title, message, read: false, ...options }),
      
    info: (title: string, message: string, options?: { autoHide?: boolean; duration?: number }) =>
      addNotification({ type: 'info', title, message, read: false, ...options }),
      
    notify: addNotification,
  };
}