/**
 * STEP 2 - Open the login page, fill in dummy Username/Password, then pause
 * so you can type the CAPTCHA yourself and click Login.
 *
 * Run with:   npm run step2
 *
 * What should happen:
 *   1. A Chromium window opens and loads the EPFO employer login page.
 *   2. The script types a dummy username and password into the form.
 *   3. The script pauses for ~15 seconds with a countdown in the terminal.
 *      During this pause: click into the CAPTCHA box, type what you see,
 *      then click the Login button yourself.
 *   4. After the pause, the browser stays open until you press Enter, so
 *      you can see whether the login worked.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const config = require('./config');

async function main() {
  console.log('[step2] Launching a visible Chromium browser...');

  const browser = await chromium.launch({
    headless: config.headless,
    slowMo: config.slowMo,
    args: ['--start-maximized'],
  });

  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(config.navigationTimeout);

  console.log(`[step2] Navigating to: ${config.loginUrl}`);
  try {
    await page.goto(config.loginUrl, { waitUntil: 'domcontentloaded' });
  } catch (err) {
    console.error('[step2] FAILED to load the page.');
    console.error(`[step2] Reason: ${err.message}`);
    await browser.close();
    process.exitCode = 1;
    return;
  }
  console.log(`[step2] Page loaded: "${await page.title()}"`);

  // --- Dismiss the "Alert" popup that EPFO shows on load, if present ---
  await dismissAlertPopup(page);

  // --- Fill username ---
  const usernameField = await findFirstMatch(page, config.selectors.username);
  if (!usernameField) {
    await failWithHelp(page, browser, 'username', config.selectors.username);
    return;
  }
  await usernameField.fill(config.dummyUsername);
  console.log(`[step2] Typed dummy username into: ${usernameField._matchedSelector}`);

  // --- Fill password ---
  const passwordField = await findFirstMatch(page, config.selectors.password);
  if (!passwordField) {
    await failWithHelp(page, browser, 'password', config.selectors.password);
    return;
  }
  await passwordField.fill(config.dummyPassword);
  console.log(`[step2] Typed dummy password into: ${passwordField._matchedSelector}`);

  // --- Screenshot before the manual CAPTCHA step ---
  const shotDir = path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const beforeShot = path.join(shotDir, 'step2-before-captcha.png');
  await page.screenshot({ path: beforeShot, fullPage: true });
  console.log(`[step2] Screenshot saved to: ${beforeShot}`);

  // --- Pause for manual CAPTCHA + Login click ---
  console.log('');
  console.log('=========================================================');
  console.log(' Username and password are filled in.');
  console.log(' NOW: click the CAPTCHA box, type what you see, then click');
  console.log(' the Login button yourself.');
  console.log('=========================================================');
  await countdown(config.captchaPauseMs);

  const afterShot = path.join(shotDir, 'step2-after-pause.png');
  await page.screenshot({ path: afterShot, fullPage: true });
  console.log(`[step2] Screenshot saved to: ${afterShot}`);
  console.log(`[step2] Current URL: ${page.url()}`);

  console.log('');
  console.log('=========================================================');
  console.log(' Check the browser: did the login succeed (did the page');
  console.log(' navigate to a dashboard / member area)?');
  console.log(' Press ENTER here when you are done looking, to close it.');
  console.log('=========================================================');
  await waitForEnter();

  await browser.close();
  console.log('[step2] Browser closed. Done.');
}

/**
 * EPFO shows a dismissible "Alert" popup on page load that sits on top of
 * the login form and blocks clicks/typing. This closes it if it's there.
 * Safe to call even if no popup appears - it just times out quickly and
 * moves on.
 */
async function dismissAlertPopup(page) {
  const okButton = page.getByRole('button', { name: 'OK', exact: true });
  try {
    await okButton.waitFor({ state: 'visible', timeout: 4000 });
    await okButton.click();
    console.log('[step2] Dismissed the "Alert" popup.');
  } catch {
    console.log('[step2] No alert popup appeared (or it closed on its own) - continuing.');
  }
}

/**
 * Tries each CSS selector in order and returns the first one that exists on
 * the page (visible or not - we just need to find it to test with dummy data).
 * Returns null if none of them match anything.
 */
async function findFirstMatch(page, selectorList) {
  for (const selector of selectorList) {
    const locator = page.locator(selector).first();
    const count = await locator.count();
    if (count > 0) {
      locator._matchedSelector = selector;
      return locator;
    }
  }
  return null;
}

async function failWithHelp(page, browser, fieldName, triedSelectors) {
  const shotDir = path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const shotPath = path.join(shotDir, `step2-could-not-find-${fieldName}.png`);
  await page.screenshot({ path: shotPath, fullPage: true });

  console.error('');
  console.error('=========================================================');
  console.error(` [step2] Could NOT find the ${fieldName} field.`);
  console.error(' Tried these selectors, none matched:');
  triedSelectors.forEach((s) => console.error(`   - ${s}`));
  console.error(`  A screenshot was saved to: ${shotPath}`);
  console.error('');
  console.error(' To fix this: on the real EPFO site, right-click the');
  console.error(` ${fieldName} field -> Inspect -> copy the highlighted`);
  console.error(' <input ...> tag (including id/name attributes) and send');
  console.error(' it to Claude so the selector can be corrected.');
  console.error('=========================================================');

  await browser.close();
  process.exitCode = 1;
}

function countdown(ms) {
  return new Promise((resolve) => {
    let remaining = Math.ceil(ms / 1000);
    process.stdout.write(`[step2] Waiting ${remaining}s... `);
    const interval = setInterval(() => {
      remaining -= 1;
      process.stdout.write(`${remaining}s... `);
      if (remaining <= 0) {
        clearInterval(interval);
        process.stdout.write('\n');
        resolve();
      }
    }, 1000);
  });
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
  console.error('[step2] Unexpected error:', err);
  process.exitCode = 1;
});
