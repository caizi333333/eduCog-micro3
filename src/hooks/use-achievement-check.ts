'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { processAchievementResponse } from './use-achievement-notifications';

export function useAchievementCheck() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Check achievements on app load
    const checkAchievements = async () => {
      try {
        const token = localStorage.getItem('accessToken');
        if (!token) return;

        const response = await fetch('/api/achievements/check', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          processAchievementResponse(data);
        } else if (response.status === 401) {
          // Token无效，清理localStorage
          console.warn('[use-achievement-check] Token无效，清理localStorage');
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          // 不抛出错误，只是静默停止检查成就
        }
      } catch (error) {
        console.error('Failed to check achievements:', error);
      }
    };

    // Check immediately
    checkAchievements();

    // Check periodically (every 5 minutes)
    const interval = setInterval(checkAchievements, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);
}