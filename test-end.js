const { createExecutionEngine } = require('./src/lib/simulation/engine/execution-engine.ts');

async function test() {
  try {
    console.log('Testing END instruction parsing...');
    const engine = createExecutionEngine();
    
    // Test 1: Just END
    const result1 = await engine.execute('END');
    console.log('Test 1 - Just END:');
    console.log('  Final state:', result1.executionState);
    console.log('  Parse result:', engine.getParseResult());
    
    // Test 2: MOV + END  
    engine.reset();
    const result2 = await engine.execute(`
      MOV A, #55H
      END
    `);
    console.log('Test 2 - MOV + END:');
    console.log('  Final state:', result2.executionState);
    console.log('  Parse result instructions:', engine.getParseResult()?.instructions?.length);
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();