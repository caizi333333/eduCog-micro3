// 测试认证和API调用
// Node.js 18+ 内置fetch API

async function testAuth() {
  console.log('测试认证和API调用...');
  
  try {
    // 1. 测试登录
    console.log('\n1. 尝试登录...');
    const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        emailOrUsername: 'admin@educog.com',
        password: 'admin123456'
      })
    });
    
    if (!loginResponse.ok) {
      console.log('登录失败，状态码:', loginResponse.status);
      const errorText = await loginResponse.text();
      console.log('错误信息:', errorText);
      return;
    }
    
    const loginData = await loginResponse.json();
    console.log('登录成功!');
    console.log('用户信息:', loginData.user);
    
    const token = loginData.accessToken;
    console.log('Token获取成功');
    
    // 2. 使用token测试成就API
    console.log('\n2. 测试成就API...');
    const achievementsResponse = await fetch('http://localhost:3000/api/achievements', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('成就API状态码:', achievementsResponse.status);
    
    if (achievementsResponse.ok) {
      const achievementsData = await achievementsResponse.json();
      console.log('成就API响应成功!');
      console.log('成就数量:', achievementsData.achievements?.length || 0);
      console.log('统计信息:', achievementsData.stats);
      
      if (achievementsData.achievements && achievementsData.achievements.length > 0) {
        console.log('第一个成就:', achievementsData.achievements[0]);
      }
    } else {
      const errorText = await achievementsResponse.text();
      console.log('成就API错误:', errorText);
    }
    
    // 3. 测试用户统计API
    console.log('\n3. 测试用户统计API...');
    const statsResponse = await fetch('http://localhost:3000/api/user/stats', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('用户统计API状态码:', statsResponse.status);
    
    if (statsResponse.ok) {
      const statsData = await statsResponse.json();
      console.log('用户统计API响应成功!');
      console.log('统计数据:', statsData);
    } else {
      const errorText = await statsResponse.text();
      console.log('用户统计API错误:', errorText);
    }
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
}

testAuth();