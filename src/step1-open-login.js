/**
 * STEP 1 - Open a visible browser and load the EPFO employer login page.
 *
 * Run with:   npm run step1
 *
 * What should happen:
 *   1. A Chromium window opens on your screen.
 *   2. It navigates to the EPFO Unified Portal employer login page.
 *   3. A screenshot is saved into the screenshots/ folder.
 *   4. The browser STAYS OPEN until you press Enter in the terminal.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const config = require('./config');

async function main() {
  console.log('[step1] Launching a visible Chromium browser...');

  const browser = await chromium.launch({
    headless: config.headless,
    slowMo: config.slowMo,
    args: ['--start-maximized'],
  });

  // viewport: null makes the page fill the maximized window instead of a small 1280x720 box.
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(config.navigationTimeout);

  console.log(`[step1] Navigating to: ${config.loginUrl}`);

  try {
    await page.goto(config.loginUrl, { waitUntil: 'domcontentloaded' });
  } catch (err) {
    console.error('[step1] FAILED to load the page.');
    console.error(`[step1] Reason: ${err.message}`);
    console.error('[step1] Check your internet connection, then try again.');
    await browser.close();
    process.exitCode = 1;
    return;
  }

  const title = await page.title();
  console.log(`[step1] Page loaded. Title: "${title}"`);
  console.log(`[step1] Final URL: ${page.url()}`);

  // Save proof that the page rendered, so we can look at it later if anything goes wrong.
  const shotDir = path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const shotPath = path.join(shotDir, 'step1-login-page.png');
  await page.screenshot({ path: shotPath, fullPage: true });
  console.log(`[step1] Screenshot saved to: ${shotPath}`);

  console.log('');
  console.log('=========================================================');
  console.log(' The browser is open. Look at it and confirm you can see');
  console.log(' the EPFO employer login form (Username / Password /');
  console.log(' CAPTCHA boxes).');
  console.log('');
  console.log(' When you are done looking, press ENTER here to close it.');
  console.log('=========================================================');

  await waitForEnter();

  await browser.close();
  console.log('[step1] Browser closed. Done.');
}

function waitForEnter() {
  return new Promise((resolve) => {
    process.stdin.resume();
    process.stdin.once('data', () => {
      process.stdin.pause();
      resolve();
    });
  });
}

main().catch((err) => {
  console.error('[step1] Unexpected error:', err);
  process.exitCode = 1;
});
