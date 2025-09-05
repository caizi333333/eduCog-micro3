const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    // First, delete the test user if it exists
    await prisma.user.deleteMany({
      where: {
        email: 'test@example.com'
      }
    });

    // Use a simple password hash for testing
    const hashedPassword = 'test-password-hash';

    // Create the test user
    const user = await prisma.user.create({
      data: {
        id: "cmf4t2rua0000d7w8lutcri05",
        email: "test@example.com",
        username: "testuser", 
        name: "测试用户",
        password: hashedPassword,
        role: "STUDENT",
        status: "ACTIVE",
        studentId: "TEST001",
        class: "测试班级",
        grade: "测试年级",
        major: "测试专业",
        totalPoints: 0
      }
    });

    console.log('Test user created:', user);

    // Create some test learning progress data
    await prisma.learningProgress.create({
      data: {
        userId: user.id,
        moduleId: "test-module-1",
        chapterId: "test-chapter-1",
        progress: 100,
        status: "COMPLETED",
        timeSpent: 3600,
        completedAt: new Date()
      }
    });

    console.log('Test learning progress created');

    // Create some test quiz data
    await prisma.quizAttempt.create({
      data: {
        userId: user.id,
        quizId: "test-quiz-1", 
        score: 95,
        totalQuestions: 10,
        correctAnswers: 9,
        completedAt: new Date(),
        timeSpent: 600
      }
    });

    console.log('Test quiz attempt created');

  } catch (error) {
    console.error('Error creating test user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();