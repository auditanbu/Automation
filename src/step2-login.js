/**
 * STEP 2 - Open the login page, dismiss the Alert popup, fill in your real
 * Username/Password, then wait while you type the CAPTCHA and click Sign In.
 *
 * Run with:   npm.cmd run step2
 *
 * Credentials come from secrets.local.json (git-ignored).
 * Create it once with:   npm.cmd run setup
 *
 * What should happen:
 *   1. A Chromium window opens and loads the EPFO employer login page.
 *   2. The script clicks OK on the "Alert" popup.
 *   3. The script types your username and password into the form.
 *   4. The script waits, watching for you to finish. During this wait:
 *      click into the CAPTCHA box, type what you see, then click Sign In.
 *   5. The script detects whether the login actually succeeded and says so.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const config = require('./config');

const secrets = config.loadSecrets(['username', 'password']);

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
  await usernameField.fill(secrets.username);
  console.log(`[step2] Typed username into: ${usernameField._matchedSelector}`);

  // --- Fill password ---
  const passwordField = await findFirstMatch(page, config.selectors.password);
  if (!passwordField) {
    await failWithHelp(page, browser, 'password', config.selectors.password);
    return;
  }
  await passwordField.fill(secrets.password);
  console.log(`[step2] Typed password into: ${passwordField._matchedSelector} (not shown)`);

  // --- Screenshot before the manual CAPTCHA step ---
  const shotDir = path.join(__dirname, '..', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const beforeShot = path.join(shotDir, 'step2-before-captcha.png');
  await page.screenshot({ path: beforeShot, fullPage: true });
  console.log(`[step2] Screenshot saved to: ${beforeShot}`);

  // --- Wait for the manual CAPTCHA + Sign In click ---
  console.log('');
  console.log('=========================================================');
  console.log(' Username and password are filled in.');
  console.log('');
  console.log(' NOW, in the browser window:');
  console.log('   1. Click the CAPTCHA box');
  console.log('   2. Type the letters you see in the picture');
  console.log('   3. Click "Sign In"');
  console.log('');
  console.log(' Take your time - this script waits and watches.');
  console.log('=========================================================');

  const loggedIn = await waitForLogin(page, config.loginWaitMs);

  const afterShot = path.join(shotDir, 'step2-after-login.png');
  await page.screenshot({ path: afterShot, fullPage: true });

  console.log('');
  if (loggedIn) {
    console.log('=========================================================');
    console.log(' LOGIN SUCCEEDED.');
    console.log(`  Now on: ${page.url()}`);
    console.log('=========================================================');
  } else {
    console.log('=========================================================');
    console.log(' Login not detected - still on the sign-in page.');
    console.log(' Possible reasons: CAPTCHA typed wrong, wrong password,');
    console.log(' or you ran out of time. Just run step2 again.');
    console.log('=========================================================');
  }
  console.log(`[step2] Screenshot saved to: ${afterShot}`);

  console.log('');
  console.log(' Press ENTER here to close the browser.');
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

/**
 * Polls until the page leaves the sign-in screen, which is how we know the
 * CAPTCHA + Sign In actually worked. Much friendlier than a fixed countdown:
 * it finishes the moment you're in, and it doesn't give up too early.
 *
 * Returns true if login was detected, false if we ran out of time.
 */
async function waitForLogin(page, timeoutMs) {
  const startUrl = page.url();
  const deadline = Date.now() + timeoutMs;
  let lastLogged = 0;

  while (Date.now() < deadline) {
    // The employer portal lands on a URL containing "home" / "dashboard" once
    // signed in; either way it stops being the plain login URL.
    const url = page.url();
    if (url !== startUrl && !/\/epfo\/?$/.test(url)) {
      return true;
    }

    const secondsLeft = Math.ceil((deadline - Date.now()) / 1000);
    if (secondsLeft !== lastLogged && secondsLeft % 15 === 0) {
      console.log(`[step2] Still waiting for sign-in... (${secondsLeft}s left)`);
      lastLogged = secondsLeft;
    }

    await page.waitForTimeout(500);
  }

  return false;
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
