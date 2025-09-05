#!/usr/bin/env tsx

/**
 * Database Performance Testing Script
 * 
 * This script measures API response times and database query performance
 * to validate the optimizations implemented in Task 006.
 * 
 * Usage: npx tsx scripts/test-database-performance.ts
 */

import { performance } from 'perf_hooks';
import { prisma } from '../src/lib/prisma';
import { 
  getUser,
  getUserStats,
  getUserAchievements,
  getLearningProgress
} from '../src/lib/query-cache';

interface PerformanceResult {
  operation: string;
  duration: number;
  success: boolean;
  error?: string;
}

class PerformanceTestSuite {
  private results: PerformanceResult[] = [];

  async measureOperation<T>(
    operationName: string,
    operation: () => Promise<T>
  ): Promise<T | null> {
    const startTime = performance.now();
    
    try {
      const result = await operation();
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      this.results.push({
        operation: operationName,
        duration,
        success: true
      });
      
      console.log(`✅ ${operationName}: ${duration.toFixed(2)}ms`);
      return result;
    } catch (error) {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      this.results.push({
        operation: operationName,
        duration,
        success: false,
        error: error instanceof Error ? error.message : String(error)
      });
      
      console.log(`❌ ${operationName}: ${duration.toFixed(2)}ms (ERROR: ${error})`);
      return null;
    }
  }

  async testBasicQueries() {
    console.log('\n📊 Testing Basic Database Queries');
    console.log('=====================================');

    // Test basic user lookup
    await this.measureOperation('Basic User Lookup', async () => {
      return await prisma.user.findFirst({
        select: { id: true, email: true, username: true }
      });
    });

    // Test user activity query (should benefit from composite index)
    await this.measureOperation('User Activity Query (userId + createdAt)', async () => {
      const user = await prisma.user.findFirst({ select: { id: true } });
      if (!user) return null;
      
      return await prisma.userActivity.findMany({
        where: {
          userId: user.id,
          createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      });
    });

    // Test quiz attempts query with score filter
    await this.measureOperation('Quiz Attempts Query (userId + score)', async () => {
      const user = await prisma.user.findFirst({ select: { id: true } });
      if (!user) return null;
      
      return await prisma.quizAttempt.findMany({
        where: {
          userId: user.id,
          score: { gte: 80 }
        },
        orderBy: { completedAt: 'desc' },
        take: 5
      });
    });

    // Test learning progress query with status filter
    await this.measureOperation('Learning Progress Query (userId + status)', async () => {
      const user = await prisma.user.findFirst({ select: { id: true } });
      if (!user) return null;
      
      return await prisma.learningProgress.findMany({
        where: {
          userId: user.id,
          status: 'COMPLETED'
        },
        orderBy: { completedAt: 'desc' },
        take: 10
      });
    });
  }

  async testCachedQueries() {
    console.log('\n🚀 Testing Cached Queries');
    console.log('==========================');

    const user = await prisma.user.findFirst({ select: { id: true } });
    if (!user) {
      console.log('❌ No user found for cache testing');
      return;
    }

    const userId = user.id;

    // Test cached user lookup
    await this.measureOperation('Cached User Lookup', async () => {
      return await getUser(userId);
    });

    // Test cached user stats (aggregation queries)
    await this.measureOperation('Cached User Stats (Multiple Aggregations)', async () => {
      return await getUserStats(userId);
    });

    // Test cached achievements
    await this.measureOperation('Cached User Achievements', async () => {
      return await getUserAchievements(userId);
    });

    // Test cached learning progress
    await this.measureOperation('Cached Learning Progress', async () => {
      return await getLearningProgress(userId, 'module-1', 'chapter-1');
    });
  }

  async testComplexQueries() {
    console.log('\n🔍 Testing Complex Queries');
    console.log('============================');

    // Test achievement system query pattern (multiple aggregations)
    await this.measureOperation('Achievement Stats Aggregation (Old Pattern)', async () => {
      const user = await prisma.user.findFirst({ select: { id: true } });
      if (!user) return null;

      const [learningStats, quizStats, experimentStats, codeRuns, debugSuccess] = await Promise.all([
        prisma.learningProgress.aggregate({
          where: { userId: user.id },
          _sum: { timeSpent: true },
          _count: { _all: true }
        }),
        prisma.quizAttempt.aggregate({
          where: { userId: user.id },
          _avg: { score: true },
          _count: { _all: true }
        }),
        prisma.userActivity.aggregate({
          where: { 
            userId: user.id, 
            action: { in: ['COMPLETE_EXPERIMENT', 'START_EXPERIMENT'] }
          },
          _count: { _all: true }
        }),
        prisma.userActivity.count({
          where: { 
            userId: user.id,
            action: 'RUN_CODE'
          }
        }),
        prisma.userActivity.count({
          where: { 
            userId: user.id,
            action: 'DEBUG_SUCCESS'
          }
        })
      ]);

      return { learningStats, quizStats, experimentStats, codeRuns, debugSuccess };
    });

    // Test learning progress dashboard query
    await this.measureOperation('Learning Progress Dashboard Query', async () => {
      const user = await prisma.user.findFirst({ select: { id: true } });
      if (!user) return null;

      return await prisma.learningProgress.findMany({
        where: { userId: user.id },
        include: {
          learningPath: {
            select: {
              name: true,
              description: true,
              status: true
            }
          }
        },
        orderBy: { lastAccessAt: 'desc' }
      });
    });
  }

  generateReport() {
    console.log('\n📈 Performance Test Report');
    console.log('===========================');

    const successfulTests = this.results.filter(r => r.success);
    const failedTests = this.results.filter(r => !r.success);

    console.log(`\n📊 Summary:`);
    console.log(`   Total tests: ${this.results.length}`);
    console.log(`   Successful: ${successfulTests.length}`);
    console.log(`   Failed: ${failedTests.length}`);

    if (successfulTests.length > 0) {
      const avgDuration = successfulTests.reduce((sum, r) => sum + r.duration, 0) / successfulTests.length;
      const fastestTest = successfulTests.reduce((min, r) => r.duration < min.duration ? r : min);
      const slowestTest = successfulTests.reduce((max, r) => r.duration > max.duration ? r : max);

      console.log(`\n⚡ Performance Metrics:`);
      console.log(`   Average response time: ${avgDuration.toFixed(2)}ms`);
      console.log(`   Fastest operation: ${fastestTest.operation} (${fastestTest.duration.toFixed(2)}ms)`);
      console.log(`   Slowest operation: ${slowestTest.operation} (${slowestTest.duration.toFixed(2)}ms)`);

      // Performance target analysis
      const under50ms = successfulTests.filter(r => r.duration < 50).length;
      const under100ms = successfulTests.filter(r => r.duration < 100).length;
      const under200ms = successfulTests.filter(r => r.duration < 200).length;

      console.log(`\n🎯 Target Achievement:`);
      console.log(`   Under 50ms: ${under50ms}/${successfulTests.length} (${(under50ms/successfulTests.length*100).toFixed(1)}%)`);
      console.log(`   Under 100ms: ${under100ms}/${successfulTests.length} (${(under100ms/successfulTests.length*100).toFixed(1)}%)`);
      console.log(`   Under 200ms: ${under200ms}/${successfulTests.length} (${(under200ms/successfulTests.length*100).toFixed(1)}%)`);
    }

    if (failedTests.length > 0) {
      console.log(`\n❌ Failed Tests:`);
      failedTests.forEach(test => {
        console.log(`   - ${test.operation}: ${test.error}`);
      });
    }

    // Performance assessment
    if (successfulTests.length > 0) {
      const avgDuration = successfulTests.reduce((sum, r) => sum + r.duration, 0) / successfulTests.length;
      
      if (avgDuration < 100) {
        console.log(`\n🎉 EXCELLENT: Average response time of ${avgDuration.toFixed(2)}ms meets performance targets!`);
      } else if (avgDuration < 200) {
        console.log(`\n✅ GOOD: Average response time of ${avgDuration.toFixed(2)}ms is acceptable.`);
      } else {
        console.log(`\n⚠️  NEEDS IMPROVEMENT: Average response time of ${avgDuration.toFixed(2)}ms exceeds targets.`);
      }
    }
  }
}

async function main() {
  console.log('🔧 Database Performance Test Suite');
  console.log('==================================');
  console.log('Testing Task 006: Database Performance Optimization');
  console.log('');

  const testSuite = new PerformanceTestSuite();

  try {
    // Check database connection
    console.log('🔗 Checking database connection...');
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Database connected successfully');

    // Run test suites
    await testSuite.testBasicQueries();
    await testSuite.testCachedQueries();
    await testSuite.testComplexQueries();

    // Generate final report
    testSuite.generateReport();

  } catch (error) {
    console.error('💥 Test suite failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test suite
if (require.main === module) {
  main()
    .catch(error => {
      console.error('💥 Unhandled error:', error);
      process.exit(1);
    });
}

export { PerformanceTestSuite };