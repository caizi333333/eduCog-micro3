import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { 
  ACHIEVEMENTS_V2,
  checkAchievementUnlock,
  type Achievement
} from '@/lib/achievements-v2';
import { 
  getUser,
  getUserStats, 
  getUserAchievements,
  invalidateUserStatsCache
} from '@/lib/query-cache';

// 获取用户成就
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

    // 使用缓存获取用户数据和统计信息 (Performance optimization)
    const [user, userAchievements, userStats] = await Promise.all([
      getUser(payload.userId),
      getUserAchievements(payload.userId),
      getUserStats(payload.userId)
    ]);
    
    if (!user || user.status !== 'ACTIVE') {
      return NextResponse.json({ 
        error: '用户不存在',
        message: '用户账户不存在或已禁用'
      }, { status: 404 });
    }

    // 检查ACHIEVEMENTS_V2是否正确导入
    if (!ACHIEVEMENTS_V2 || !Array.isArray(ACHIEVEMENTS_V2)) {
      console.error('ACHIEVEMENTS_V2 not properly imported:', ACHIEVEMENTS_V2);
      throw new Error('Achievement system not initialized');
    }
    
    // 生成成就列表 - 基于新的ACHIEVEMENTS_V2系统
    const achievementList: Array<{
      id: string;
      achievementId: string;
      name: string;
      description: string;
      icon: string;
      category: string;
      tier: string;
      unlocked: boolean;
      isUnlocked: boolean;
      unlockedAt?: Date;
      progress: number;
      progressPercentage: number;
    }> = [];
    
    ACHIEVEMENTS_V2.forEach((achievement) => {
      const userAch = userAchievements.find(a => a.achievementId === achievement.id);
      const unlockInfo = checkAchievementUnlock(achievement, userStats);
      
      const achievementEntry = {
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
      } as any;
      
      if (userAch?.unlockedAt) {
        achievementEntry.unlockedAt = userAch.unlockedAt;
      }
      
      achievementList.push(achievementEntry);
    });

    // 统计信息
    const totalPossibleAchievements = achievementList.length;
    const unlockedCount = achievementList.filter(a => a.unlocked).length;
    const latestUnlocked = achievementList
      .filter(a => a.unlocked && a.unlockedAt)
      .sort((a, b) => new Date(b.unlockedAt!).getTime() - new Date(a.unlockedAt!).getTime())[0];
    
    const stats = {
      totalAchievements: totalPossibleAchievements,
      unlockedAchievements: unlockedCount,
      completionRate: Math.round((unlockedCount / totalPossibleAchievements) * 100),
      latestAchievement: latestUnlocked ? {
        name: latestUnlocked.name,
        unlockedAt: latestUnlocked.unlockedAt
      } : null,
      totalPoints: user?.totalPoints || 0,
      bronzeBadges: achievementList.filter(a => a.unlocked && a.tier === 'bronze').length,
      silverBadges: achievementList.filter(a => a.unlocked && a.tier === 'silver').length,
      goldBadges: achievementList.filter(a => a.unlocked && a.tier === 'gold').length,
      platinumBadges: achievementList.filter(a => a.unlocked && a.tier === 'platinum').length,
      badges: {
        bronze: achievementList.filter(a => a.unlocked && a.tier === 'bronze').length,
        silver: achievementList.filter(a => a.unlocked && a.tier === 'silver').length,
        gold: achievementList.filter(a => a.unlocked && a.tier === 'gold').length,
        platinum: achievementList.filter(a => a.unlocked && a.tier === 'platinum').length
      }
    };

    return NextResponse.json({
      success: true,
      achievements: achievementList,
      stats,
      userStats
    });

  } catch (error) {
    console.error('获取成就失败:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      name: error instanceof Error ? error.name : 'Unknown'
    });
    
    // 检查是否是数据库连接错误
    if (error instanceof Error && error.message.includes('Database connection')) {
      return NextResponse.json({ 
        error: '服务器内部错误',
        details: '数据库连接失败'
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

// 解锁成就
export async function POST(request: Request) {
  try {
    const authorization = request.headers.get('authorization');
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json({ 
        error: '未授权',
        message: '请先登录'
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

    let data;
    try {
      data = await request.json();
    } catch (error) {
      return NextResponse.json({ 
        error: '请求格式错误',
        message: '无效的JSON格式'
      }, { status: 400 });
    }
    
    const { achievementId, name, description, icon, category, progress } = data;

    // 验证成就ID
    const achievement = ACHIEVEMENTS_V2.find(a => a.id === achievementId);
    if (!achievement) {
      return NextResponse.json(
        { error: 'Invalid achievement ID' },
        { status: 400 }
      );
    }

    // 检查成就是否已存在
    const existing = await prisma.userAchievement.findUnique({
      where: {
        userId_achievementId: {
          userId: payload.userId,
          achievementId: achievementId
        }
      }
    });

    if (existing) {
      // 更新进度
      if (progress !== undefined && progress < 100) {
        const updated = await prisma.userAchievement.update({
          where: { id: existing.id },
          data: { progress }
        });
        return NextResponse.json({
          success: true,
          achievement: updated,
          message: '成就进度已更新'
        });
      }
      
      return NextResponse.json({
        success: false,
        message: '成就已解锁'
      });
    }

    // 创建新成就
    const newAchievement = await prisma.userAchievement.create({
      data: {
        userId: payload.userId,
        achievementId,
        name,
        description,
        icon,
        category,
        progress: progress || 100
      }
    });

    // 记录活动
    await prisma.userActivity.create({
      data: {
        userId: payload.userId,
        action: 'UNLOCK_ACHIEVEMENT',
        details: JSON.stringify({
          achievementId,
          achievementName: name
        })
      }
    });

    return NextResponse.json({
      success: true,
      achievement: newAchievement,
      message: '恭喜！您解锁了新成就'
    });

  } catch (error) {
    console.error('解锁成就失败:', error);
    
    // 检查是否是数据库连接错误
    if (error instanceof Error && error.message.includes('Database connection')) {
      return NextResponse.json({ 
        error: '服务器内部错误',
        details: '数据库连接失败'
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: '服务器内部错误',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}