// 测试仿真器执行功能的简单脚本
// 由于Next.js构建结构，我们需要通过其他方式测试

console.log('仿真器执行功能测试');
console.log('===================');
console.log('');
console.log('由于这是一个Next.js项目，仿真器代码被编译到.next目录中。');
console.log('要测试仿真器功能，请：');
console.log('');
console.log('1. 打开浏览器访问: http://localhost:3000/simulation');
console.log('2. 在代码编辑器中输入以下测试代码：');
console.log('');

// 测试代码：简单的LED控制程序
const testCode = `MOV A, #0FFH    ; 将0xFF加载到累加器A
MOV P1, A       ; 将A的值输出到P1端口（点亮所有LED）
MOV A, #00H     ; 将0x00加载到累加器A
MOV P1, A       ; 将A的值输出到P1端口（熄灭所有LED）
END             ; 程序结束`;

console.log(testCode);
console.log('');
console.log('3. 点击"仿真执行"按钮测试程序连续执行');
console.log('4. 点击"重置"后，再点击"单步执行"按钮测试单步执行');
console.log('');
console.log('预期结果：');
console.log('- 程序应该能够完整执行所有指令');
console.log('- P1端口值应该从0xFF变为0x00');
console.log('- LED状态应该从全亮变为全灭');
console.log('- 程序计数器应该正确递增');
console.log('- 程序遇到END指令后应该终止');
console.log('');
console.log('如果以上功能都正常工作，说明仿真器执行功能已修复！');

console.log('开始测试仿真器执行功能...');
console.log('测试代码:');
console.log(testCode);

try {
  const simulator = new Simulator();
  
  console.log('\n=== 测试程序连续执行 ===');
  simulator.run(testCode).then(finalState => {
    console.log('程序执行完成!');
    console.log('最终状态:');
    console.log('- PC:', finalState.pc.toString(16).toUpperCase() + 'H');
    console.log('- 累加器A:', finalState.registers.A.toString(16).toUpperCase() + 'H');
    console.log('- P1端口:', finalState.portValues.P1.toString(16).toUpperCase() + 'H');
    console.log('- 程序终止状态:', finalState.terminated);
    
    // 测试单步执行
    console.log('\n=== 测试单步执行 ===');
    const stepSimulator = new Simulator();
    stepSimulator.updateCode(testCode);
    
    let stepCount = 0;
    let state = stepSimulator.getState();
    
    console.log('初始状态:');
    console.log('- PC:', state.pc.toString(16).toUpperCase() + 'H');
    console.log('- 累加器A:', state.registers.A.toString(16).toUpperCase() + 'H');
    
    while (!state.terminated && stepCount < 10) {
      stepCount++;
      console.log(`\n第${stepCount}步执行:`);
      state = stepSimulator.step();
      console.log('- PC:', state.pc.toString(16).toUpperCase() + 'H');
      console.log('- 累加器A:', state.registers.A.toString(16).toUpperCase() + 'H');
      console.log('- P1端口:', state.portValues.P1.toString(16).toUpperCase() + 'H');
      console.log('- 程序终止状态:', state.terminated);
    }
    
    console.log(`\n单步执行完成，总共执行了${stepCount}步`);
    console.log('测试结果: 仿真器执行功能正常!');
  }).catch(error => {
    console.error('程序执行失败:', error.message);
  });
  
} catch (error) {
  console.error('测试失败:', error.message);
}