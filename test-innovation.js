const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ 
    headless: false,  // 显示浏览器窗口
    args: ['--no-sandbox'] 
  });
  const page = await browser.newPage();
  
  try {
    console.log('正在访问登录页面...');
    await page.goto('http://localhost:3000/login');
    await page.waitForSelector('#login-email');
    
    console.log('填写登录信息...');
    await page.type('#login-email', 'admin');
    await page.type('#login-password', '123456');
    
    console.log('提交登录...');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);
    
    console.log('导航到创新展示页面...');
    await page.goto('http://localhost:3000/innovation-showcase');
    await page.waitForSelector('h1');
    
    console.log('截取页面截图...');
    await page.screenshot({ 
      path: 'innovation-showcase-test.png', 
      fullPage: true,
      width: 1920,
      height: 1080
    });
    
    console.log('测试完成！截图已保存为 innovation-showcase-test.png');
    
    // 等待5秒让我们查看效果
    await page.waitForTimeout(5000);
    
  } catch (error) {
    console.error('测试过程中出现错误:', error);
  } finally {
    await browser.close();
  }
})();