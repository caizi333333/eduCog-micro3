import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { 
  ACHIEVEMENTS_V2,
  checkAchievementUnlock
} from '@/lib/achievements-v2';
import { 
  getUser,
  getUserStats, 
  getUserAchievements
} from '@/lib/query-cache';

// 调试版本的成就API
export async function GET(request: Request) {
  try {
    const authorization = request.headers.get('authorization');
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json({ 
        error: '未授权',
        message: '请先登录以查看成就'
      }, { status: 401 });
    }

    const token = authorization.substring(7);
    const payload = await verifyToken(token);
    
    if (!payload) {
      return NextResponse.json({ 
        error: '无效的令牌',
        message: '登录已过期，请重新登录'
      }, { status: 401 });
    }

    console.log('[DEBUG] Getting user data for:', payload.userId);

    // 获取用户数据
    const user = await getUser(payload.userId);
    if (!user || user.status !== 'ACTIVE') {
      return NextResponse.json({ 
        error: '用户不存在',
        message: '用户账户不存在或已禁用'
      }, { status: 404 });
    }

    console.log('[DEBUG] User found:', user.id);

    // 获取用户统计信息
    let userStats = {};
    try {
      userStats = await getUserStats(payload.userId);
      console.log('[DEBUG] User stats:', JSON.stringify(userStats, null, 2));
    } catch (error) {
      console.error('[DEBUG] Error getting user stats:', error);
      userStats = {};
    }

    // 获取用户已解锁成就
    let userAchievements: any[] = [];
    try {
      userAchievements = await getUserAchievements(payload.userId);
      console.log('[DEBUG] User achievements count:', userAchievements.length);
    } catch (error) {
      console.error('[DEBUG] Error getting user achievements:', error);
      userAchievements = [];
    }

    // 检查ACHIEVEMENTS_V2
    if (!ACHIEVEMENTS_V2 || !Array.isArray(ACHIEVEMENTS_V2)) {
      console.error('[DEBUG] ACHIEVEMENTS_V2 not properly loaded:', ACHIEVEMENTS_V2);
      return NextResponse.json({ 
        error: 'Achievement system not initialized',
        debug: { achievements_v2: ACHIEVEMENTS_V2 }
      }, { status: 500 });
    }

    console.log('[DEBUG] ACHIEVEMENTS_V2 count:', ACHIEVEMENTS_V2.length);

    // 测试前几个成就
    const achievementList = [];
    const firstFewAchievements = ACHIEVEMENTS_V2.slice(0, 3);
    
    for (const achievement of firstFewAchievements) {
      try {
        console.log('[DEBUG] Processing achievement:', achievement.id);
        
        const userAch = userAchievements.find(a => a.achievementId === achievement.id);
        console.log('[DEBUG] Found user achievement:', userAch ? 'YES' : 'NO');
        
        const unlockInfo = checkAchievementUnlock(achievement, userStats);
        console.log('[DEBUG] Unlock info:', unlockInfo);
        
        const achievementEntry: any = {
          id: achievement.id,
          achievementId: achievement.id,
          name: achievement.title,
          description: achievement.description,
          icon: achievement.icon || '🏆',
          category: achievement.category,
          tier: achievement.tier,
          unlocked: userAch?.unlockedAt ? true : unlockInfo.unlocked,
          isUnlocked: userAch?.unlockedAt ? true : unlockInfo.unlocked,
          progress: Math.round(unlockInfo.progress),
          progressPercentage: Math.round(unlockInfo.progress)
        };
        
        if (userAch?.unlockedAt) {
          achievementEntry.unlockedAt = userAch.unlockedAt;
        }
        
        achievementList.push(achievementEntry);
        console.log('[DEBUG] Achievement processed successfully:', achievement.id);
        
      } catch (error) {
        console.error('[DEBUG] Error processing achievement:', achievement.id, error);
        // 继续处理下一个成就
      }
    }

    return NextResponse.json({
      success: true,
      debug: {
        userId: payload.userId,
        userStatsKeys: Object.keys(userStats),
        achievementsV2Count: ACHIEVEMENTS_V2.length,
        userAchievementsCount: userAchievements.length,
        processedCount: achievementList.length
      },
      achievements: achievementList,
      userStats
    });

  } catch (error) {
    console.error('[DEBUG] API Error:', error);
    console.error('[DEBUG] Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      name: error instanceof Error ? error.name : 'Unknown'
    });
    
    return NextResponse.json({ 
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误',
      debug: {
        errorType: typeof error,
        errorName: error instanceof Error ? error.name : 'Unknown',
        errorMessage: error instanceof Error ? error.message : 'Unknown'
      }
    }, { status: 500 });
  }
}