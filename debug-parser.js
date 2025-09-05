// 临时调试脚本
const fs = require('fs');

// 编译TypeScript文件到JavaScript，然后测试
const { exec } = require('child_process');

exec('npx tsc --outDir ./temp-build --target es2020 --module commonjs --esModuleInterop src/lib/simulation/parsers/instruction-parser.ts src/lib/simulation/utils/type-guards.ts src/lib/simulation/constants/instruction-set.ts src/types/instruction-types.ts src/types/cpu-types.ts', (error, stdout, stderr) => {
  if (error) {
    console.error('Compilation failed:', error);
    console.error(stderr);
    return;
  }
  
  console.log('TypeScript compilation successful');
  
  try {
    // 现在尝试导入和测试
    const typeGuards = require('./temp-build/src/lib/simulation/utils/type-guards.js');
    
    console.log('Testing type guards:');
    console.log('isRegister8("A"):', typeGuards.isRegister8('A'));
    console.log('isImmediate8("#55H"):', typeGuards.isImmediate8('#55H'));
    console.log('isImmediate8("#0"):', typeGuards.isImmediate8('#0'));
    
  } catch (err) {
    console.error('Runtime error:', err);
  }
});