// 简单测试END指令
const fs = require('fs');
const path = require('path');

// 读取simulator.ts源码并执行简单的文本替换来模拟END指令行为
const simulatorPath = path.join(__dirname, 'src/lib/simulator.ts');
const simulatorCode = fs.readFileSync(simulatorPath, 'utf8');

// 查找executeEND方法
const executeENDMatch = simulatorCode.match(/private executeEND\(\): void \{[^}]+\}/s);
if (executeENDMatch) {
  console.log('找到executeEND方法:');
  console.log(executeENDMatch[0]);
} else {
  console.log('未找到executeEND方法');
}

// 查找END case
const endCaseMatch = simulatorCode.match(/case 'END':[^}]+break;/s);
if (endCaseMatch) {
  console.log('\n找到END case:');
  console.log(endCaseMatch[0]);
} else {
  console.log('\n未找到END case');
}

// 查找step方法中terminated的检查
const stepTerminatedMatch = simulatorCode.match(/if \(this\.state\.terminated\) \{[^}]+\}/s);
if (stepTerminatedMatch) {
  console.log('\n找到step方法中的terminated检查:');
  console.log(stepTerminatedMatch[0]);
} else {
  console.log('\n未找到step方法中的terminated检查');
}