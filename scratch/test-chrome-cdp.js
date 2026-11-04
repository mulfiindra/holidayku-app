const { spawn } = require('child_process');
const http = require('http');

async function testCDP() {
  const chromeProc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    '--remote-debugging-port=9222',
    '--headless=new',
    '--user-data-dir=C:\\Users\\user\\AppData\\Local\\Temp\\chrome-test-profile',
    '--no-first-run',
    '--disable-gpu'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  http.get('http://127.0.0.1:9222/json/version', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('Chrome CDP Version info:', data);
      chromeProc.kill();
      process.exit(0);
    });
  }).on('error', (err) => {
    console.error('CDP connect error:', err.message);
    chromeProc.kill();
    process.exit(1);
  });
}

testCDP();

