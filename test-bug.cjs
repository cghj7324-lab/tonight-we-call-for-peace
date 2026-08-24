const puppeteer = require('puppeteer');

(async () => {
  try {
    console.log("Launching browser...");
    const browser = await puppeteer.launch({
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    const logs = [];
    page.on('console', msg => {
      logs.push(`[CONSOLE ${msg.type()}] ${msg.text()}`);
    });
    page.on('pageerror', err => {
      logs.push(`[PAGE ERROR] ${err.toString()}`);
    });

    console.log("Navigating to http://127.0.0.1:3000 ...");
    await page.goto('http://127.0.0.1:3000', { waitUntil: 'networkidle2' });

    console.log("Waiting for app to load...");
    await page.waitForSelector('#floating-speech-search-activation-btn', { timeout: 10000 });
    
    console.log("Opening speech console...");
    await page.click('#floating-speech-search-activation-btn');
    
    console.log("Waiting for input...");
    await page.waitForSelector('input[type="text"]', { timeout: 5000 });
    
    console.log("Typing 'gaza'...");
    await page.type('input[type="text"]', 'gaza');
    
    console.log("Submitting...");
    await page.keyboard.press('Enter');

    console.log("Waiting for 3 seconds to capture errors...");
    await new Promise(r => setTimeout(r, 3000));

    console.log("--- BROWSER LOGS ---");
    logs.forEach(l => console.log(l));
    console.log("--- END LOGS ---");

    await browser.close();
  } catch (err) {
    console.error("Puppeteer script failed:", err);
  }
})();
