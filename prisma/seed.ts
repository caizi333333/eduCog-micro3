import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('开始初始化数据库...');

  // 创建默认管理员账号
  const adminPassword = await bcrypt.hash('admin123456', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@educog.com' },
    update: {},
    create: {
      email: 'admin@educog.com',
      username: 'admin',
      password: adminPassword,
      name: '系统管理员',
      role: 'ADMIN',
      status: 'ACTIVE'
    }
  });

  console.log('创建管理员账号:', admin.username);

  // 创建示例教师账号
  const teacherPassword = await bcrypt.hash('teacher123456', 10);
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@educog.com' },
    update: {},
    create: {
      email: 'teacher@educog.com',
      username: 'teacher',
      password: teacherPassword,
      name: '张老师',
      role: 'TEACHER',
      status: 'ACTIVE',
      teacherId: 'T001',
      department: '计算机科学系',
      title: '副教授'
    }
  });

  console.log('创建教师账号:', teacher.username);

  // 创建示例学生账号
  const studentPassword = await bcrypt.hash('student123456', 10);
  const student = await prisma.user.upsert({
    where: { email: 'student@educog.com' },
    update: {},
    create: {
      email: 'student@educog.com',
      username: 'student',
      password: studentPassword,
      name: '李同学',
      role: 'STUDENT',
      status: 'ACTIVE',
      studentId: 'S202301001',
      class: '计科2023-1班',
      grade: '2023级',
      major: '计算机科学与技术'
    }
  });

  console.log('创建学生账号:', student.username);

  // 创建一些示例实验记录
  const experiments = ['exp01', 'exp02', 'exp03'];
  
  for (const expId of experiments) {
    await prisma.userExperiment.upsert({
      where: {
        userId_experimentId: {
          userId: student.id,
          experimentId: expId
        }
      },
      update: {},
      create: {
        userId: student.id,
        experimentId: expId,
        status: expId === 'exp01' ? 'COMPLETED' : 'NOT_STARTED',
        score: expId === 'exp01' ? 95 : null,
        completedAt: expId === 'exp01' ? new Date() : null,
        attempts: expId === 'exp01' ? 3 : 0
      }
    });
  }

  console.log('数据库初始化完成！');
  console.log('\n默认账号:');
  console.log('管理员 - 用户名: admin, 密码: admin123456');
  console.log('教师 - 用户名: teacher, 密码: teacher123456');
  console.log('学生 - 用户名: student, 密码: student123456');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('初始化失败:', e);
    await prisma.$disconnect();
    process.exit(1);
  });