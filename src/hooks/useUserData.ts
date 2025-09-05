import { useEffect, useState } from 'react';
import { useUserStore } from '@/stores/useUserStore';
import apiClient from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';

export function useUserData() {
  const { user } = useAuth();
  const { 
    userStats, 
    userAchievements, 
    setUserStats, 
    setUserAchievements, 
    shouldRefetch,
    clearUserData 
  } = useUserStore();
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUserData = async (force = false) => {
    if (!user) {
      clearUserData();
      return;
    }

    if (!force && !shouldRefetch()) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [statsResult, achievementsResult] = await Promise.allSettled([
        apiClient.get('/users/stats'),
        apiClient.get('/users/achievements')
      ]);

      if (statsResult.status === 'fulfilled' && statsResult.value?.data) {
        setUserStats(statsResult.value.data);
      }
      
      if (achievementsResult.status === 'fulfilled' && achievementsResult.value?.data) {
        setUserAchievements(achievementsResult.value.data);
      }

      // 检查是否有错误
      const errors = [];
      if (statsResult.status === 'rejected') {
        errors.push(statsResult.reason);
      }
      if (achievementsResult.status === 'rejected') {
        errors.push(achievementsResult.reason);
      }
      
      if (errors.length > 0) {
        const errorMessage = errors.map(err => err instanceof Error ? err.message : String(err)).join(', ');
        setError(errorMessage);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserData();
    } else {
      clearUserData();
    }
  }, [user]);

  return {
    userStats,
    userAchievements,
    loading,
    error,
    refetch: () => fetchUserData(true)
  };
}