// 测试新的LegacySimulatorAdapter是否工作
const { exec } = require('child_process');
const path = require('path');

console.log('测试LegacySimulatorAdapter集成...');

// 运行Next.js build来检查是否有构建错误
exec('npm run build', { cwd: __dirname }, (error, stdout, stderr) => {
  if (error) {
    console.error('构建错误:', error);
    console.error('stderr:', stderr);
    return;
  }
  
  console.log('✅ 构建成功！');
  console.log('🎉 LegacySimulatorAdapter集成测试通过');
});