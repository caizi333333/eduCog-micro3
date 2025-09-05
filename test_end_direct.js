// 直接测试END指令问题
const fs = require('fs');
const path = require('path');

console.log('直接分析END指令问题...');

// 读取测试文件
const testFile = path.join(__dirname, 'src/__tests__/lib/simulator-enhanced.test.ts');
const testContent = fs.readFileSync(testFile, 'utf8');

// 查找失败的测试
const testMatch = testContent.match(/it\('应该正确处理程序终止'[\s\S]*?\}\);/m);
if (testMatch) {
  console.log('找到失败的测试用例:');
  console.log(testMatch[0]);
  console.log('\n=== 分析 ===');
  
  // 分析测试步骤
  const lines = testMatch[0].split('\n');
  lines.forEach((line, index) => {
    if (line.includes('updateCode') || line.includes('step()') || line.includes('expect')) {
      console.log(`第${index + 1}行: ${line.trim()}`);
    }
  });
} else {
  console.log('未找到测试用例');
}

// 读取simulator.ts文件
const simulatorFile = path.join(__dirname, 'src/lib/simulator.ts');
const simulatorContent = fs.readFileSync(simulatorFile, 'utf8');

// 查找executeEND方法
const executeENDMatch = simulatorContent.match(/private executeEND\(\): void \{[^}]*\}/s);
if (executeENDMatch) {
  console.log('\n找到executeEND方法:');
  console.log(executeENDMatch[0]);
} else {
  console.log('\n未找到executeEND方法');
}

// 查找所有设置terminated的地方
const terminatedMatches = simulatorContent.match(/terminated\s*=\s*true/g);
if (terminatedMatches) {
  console.log(`\n找到${terminatedMatches.length}处设置terminated=true的地方:`);
  terminatedMatches.forEach((match, index) => {
    console.log(`${index + 1}. ${match}`);
  });
} else {
  console.log('\n未找到设置terminated=true的地方');
}

// 查找所有设置terminated的地方（包括false）
const allTerminatedMatches = simulatorContent.match(/terminated\s*=\s*(true|false)/g);
if (allTerminatedMatches) {
  console.log(`\n找到${allTerminatedMatches.length}处设置terminated的地方:`);
  allTerminatedMatches.forEach((match, index) => {
    console.log(`${index + 1}. ${match}`);
  });
}

console.log('\n=== 建议 ===');
console.log('1. 检查parseCode方法是否正确解析END指令');
console.log('2. 检查step方法是否在execute后还有其他逻辑');
console.log('3. 检查getInitialState方法是否被意外调用');