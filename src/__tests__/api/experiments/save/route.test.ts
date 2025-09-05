import { NextRequest } from 'next/server';
import { POST, GET } from '@/app/api/experiments/save/route';
import { verifyToken } from '@/lib/auth';
import { 
  createMockJWTPayload,
  setupAuthMock,
  clearAllMocks,
  createMockNextRequest,
  createMockPrismaClient
} from '../../../utils/test-mocks';
import { POINTS_CONFIG } from '@/lib/points-system';
import { checkAchievementsForExperiment } from '@/lib/achievement-checker';
import { prisma } from '@/lib/prisma';

// Mock dependencies
jest.mock('@/lib/auth');
jest.mock('@/lib/prisma', () => ({
  prisma: {
    experiment: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    userActivity: {
      create: jest.fn(),
    },
    userPointsTransaction: {
      create: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
  },
}));
jest.mock('@/lib/points-system', () => ({
  POINTS_CONFIG: {
    COMPLETE_EXPERIMENT: 50,
  },
}));
jest.mock('@/lib/achievement-checker');

const mockPrisma = createMockPrismaClient();
const mockVerifyToken = verifyToken as jest.MockedFunction<typeof verifyToken>;
const mockCheckAchievements = checkAchievementsForExperiment as jest.MockedFunction<typeof checkAchievementsForExperiment>;

describe('/api/experiments/save', () => {
  beforeEach(() => {
    clearAllMocks(mockPrisma as any);
  });

  describe('POST', () => {
    it('should return 401 if no authorization header', async () => {
      const request = createMockNextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        body: JSON.stringify({}) as any,
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('未授权');
    });

    it('should return 401 if invalid token', async () => {
      setupAuthMock(mockVerifyToken, null);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer invalid-token',
        },
        body: JSON.stringify({}),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('无效的令牌');
    });

    it('should return 400 if experimentId is missing', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          code: 'test code',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('缺少实验ID');
    });

    it('should create new experiment record', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (mockPrisma.experiment.findUnique as any).mockResolvedValue(null);
      (mockPrisma.experiment.create as any).mockResolvedValue({
        id: 1,
        experimentId: 'exp1',
        status: 'COMPLETED',
        attempts: 1,
        timeSpent: 300,
        completedAt: new Date(),
      });
      mockCheckAchievements.mockResolvedValue([]);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          experimentId: 'exp1',
          code: 'test code',
          results: { success: true },
          timeSpent: 300,
          status: 'COMPLETED',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.experiment.experimentId).toBe('exp1');
      expect(mockPrisma.experiment.create).toHaveBeenCalled();
      expect(mockPrisma.userActivity.create).toHaveBeenCalled();
    });

    it('should update existing experiment record', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (mockPrisma.experiment.findUnique as any).mockResolvedValue({
        id: 1,
        attempts: 1,
        timeSpent: 200,
        results: null,
      });
      (mockPrisma.experiment.update as any).mockResolvedValue({
        id: 1,
        experimentId: 'exp1',
        status: 'COMPLETED',
        attempts: 2,
        timeSpent: 500,
        completedAt: new Date(),
      });
      mockCheckAchievements.mockResolvedValue([]);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          experimentId: 'exp1',
          code: 'updated code',
          results: { success: true },
          timeSpent: 300,
          status: 'COMPLETED',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockPrisma.experiment.update).toHaveBeenCalled();
    });

    it('should award points for first completion', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (mockPrisma.experiment.findUnique as any)
        .mockResolvedValueOnce(null) // First call for finding existing record
        .mockResolvedValueOnce(null); // Second call for checking previous completion
      (mockPrisma.experiment.create as any).mockResolvedValue({
        id: 1,
        experimentId: 'exp1',
        status: 'COMPLETED',
        attempts: 1,
        timeSpent: 300,
        completedAt: new Date(),
      });
      mockCheckAchievements.mockResolvedValue([]);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          experimentId: 'exp1',
          code: 'test code',
          status: 'COMPLETED',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.pointsEarned).toBe(POINTS_CONFIG.COMPLETE_EXPERIMENT);
      expect(mockPrisma.userPointsTransaction.create).toHaveBeenCalled();
      expect(mockPrisma.user.update).toHaveBeenCalled();
    });

    it('should not award points for repeated completion', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (mockPrisma.experiment.findUnique as any)
        .mockResolvedValueOnce({ id: 1, status: 'COMPLETED' }) // First call
        .mockResolvedValueOnce({ status: 'COMPLETED' }); // Second call for checking previous completion
      (mockPrisma.experiment.update as any).mockResolvedValue({
        id: 1,
        experimentId: 'exp1',
        status: 'COMPLETED',
        attempts: 2,
        timeSpent: 500,
        completedAt: new Date(),
      });
      mockCheckAchievements.mockResolvedValue([]);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          experimentId: 'exp1',
          code: 'test code',
          status: 'COMPLETED',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.pointsEarned).toBe(0);
      expect(mockPrisma.userPointsTransaction.create).not.toHaveBeenCalled();
    });

    it('should handle achievements', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (mockPrisma.experiment.findUnique as any)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      (mockPrisma.experiment.create as any).mockResolvedValue({
        id: 1,
        experimentId: 'exp1',
        status: 'COMPLETED',
        attempts: 1,
        timeSpent: 300,
        completedAt: new Date(),
      });
      mockCheckAchievements.mockResolvedValue([
        { 
          achievementId: 'first_experiment_bronze',
          tier: 'bronze' as const,
          points: 25,
          unlocked: true
        },
      ]);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          experimentId: 'exp1',
          code: 'test code',
          status: 'COMPLETED',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.newAchievements).toHaveLength(1);
      expect(data.totalPointsEarned).toBe(75); // 50 + 25
    });

    it('should handle errors gracefully', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (mockPrisma.experiment.findUnique as any).mockRejectedValue(new Error('Database error'));

      const request = new NextRequest('http://localhost/api/experiments/save', {
        method: 'POST',
        headers: {
          'authorization': 'Bearer valid-token',
        },
        body: JSON.stringify({
          experimentId: 'exp1',
          code: 'test code',
        }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('保存实验记录失败');
      expect(data.details).toBe('Database error');
    });
  });

  describe('GET', () => {
    it('should return 401 if no authorization header', async () => {
      const request = createMockNextRequest('http://localhost/api/experiments/save') as any;

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('未授权');
    });

    it('should return 401 if invalid token', async () => {
      setupAuthMock(mockVerifyToken, null);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        headers: {
          'authorization': 'Bearer invalid-token',
        },
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('无效的令牌');
    });

    it('should return user experiments', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (prisma.experiment.findMany as any).mockResolvedValue([
        {
          id: 1,
          experimentId: 'exp1',
          status: 'COMPLETED',
          attempts: 1,
          timeSpent: 300,
          completedAt: new Date(),
        },
      ]);

      const request = new NextRequest('http://localhost/api/experiments/save', {
        headers: {
          'authorization': 'Bearer valid-token',
        },
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.experiments).toHaveLength(1);
    });

    it('should filter by experimentId when provided', async () => {
      const mockPayload = createMockJWTPayload({ userId: '1', email: 'test@example.com', role: 'student' }); setupAuthMock(mockVerifyToken, mockPayload);
      (prisma.experiment.findMany as any).mockResolvedValue([]);

      const request = new NextRequest('http://localhost/api/experiments/save?experimentId=exp1', {
        headers: {
          'authorization': 'Bearer valid-token',
        },
      });

      await GET(request);

      expect(prisma.experiment.findMany).toHaveBeenCalledWith({
        where: {
          userId: 1,
          experimentId: 'exp1',
        },
        orderBy: {
          updatedAt: 'desc',
        },
      });
    });
  });
});