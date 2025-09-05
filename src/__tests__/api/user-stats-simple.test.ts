import { NextRequest } from 'next/server';
import { GET, POST, PATCH } from '@/app/api/user/stats/route';
import { 
  createMockNextRequest,
  clearAllMocks,
  mockPrisma
} from '../utils/test-mocks';

// Mock authentication
jest.mock('@/lib/auth', () => ({
  verifyToken: jest.fn()
}));

// Mock Prisma Client
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    learningProgress: {
      findMany: jest.fn().mockResolvedValue([])
    },
    quizAttempt: {
      findMany: jest.fn().mockResolvedValue([])
    },
    userExperiment: {
      findMany: jest.fn().mockResolvedValue([])
    },
    user: {
      findUnique: jest.fn().mockResolvedValue({
        lastLoginAt: new Date(),
        createdAt: new Date()
      })
    }
  }))
}));

const { verifyToken } = require('@/lib/auth');

describe('API Routes Simple Tests', () => {
  beforeEach(() => {
    clearAllMocks(mockPrisma);
  });

  describe('GET /api/user/stats', () => {
    it('should return 401 without token', async () => {
      const request = createMockNextRequest('http://localhost:3000/api/user/stats') as any;
      const response = await GET(request);
      
      expect(response.status).toBe(401);
      const data = await response.json();
      expect(data.error).toBe('未授权');
    });

    it('should return stats with valid token', async () => {
      verifyToken.mockResolvedValue({ userId: 'user123' });
      
      const request = new NextRequest('http://localhost:3000/api/user/stats', {
        headers: {
          authorization: 'Bearer valid-token'
        }
      });
      
      const response = await GET(request);
      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(data).toHaveProperty('stats');
    });
  });

  describe('POST /api/user/stats', () => {
    it('should return 401 without token', async () => {
      const request = createMockNextRequest('http://localhost:3000/api/user/stats', {
        method: 'POST'
      }) as any;
      
      const response = await POST(request);
      expect(response.status).toBe(401);
    });

    it('should return 400 for invalid JSON', async () => {
      verifyToken.mockResolvedValue({ userId: 'user123' });
      
      const request = new NextRequest('http://localhost:3000/api/user/stats', {
        method: 'POST',
        headers: {
          authorization: 'Bearer valid-token',
          'content-type': 'application/json'
        },
        body: 'invalid json'
      });
      
      const response = await POST(request);
      expect(response.status).toBe(400);
      
      const data = await response.json();
      expect(data.error).toBe('请求格式错误');
    });
  });

  describe('PATCH /api/user/stats', () => {
    it('should return 405 for unsupported method', async () => {
      const request = createMockNextRequest('http://localhost:3000/api/user/stats', {
        method: 'PATCH'
      }) as any;
      
      const response = await PATCH(request);
      expect(response.status).toBe(405);
      
      const data = await response.json();
      expect(data.error).toBe('方法不允许');
    });
  });
});