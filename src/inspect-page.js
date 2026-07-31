/**
 * INSPECT - A helper that lists every clickable / fillable thing on whatever
 * page you are currently looking at.
 *
 * Run with:   npm.cmd run inspect
 *
 * Why this exists: to automate a button or a text box, Claude needs to know
 * its exact HTML id or name. Normally you would right-click -> Inspect and
 * copy that by hand. This script does it for you.
 *
 * How to use it:
 *   1. Run it. It logs you in (you do the CAPTCHA, same as step 2).
 *   2. Once logged in, YOU click around the real portal to reach the page you
 *      want automated next.
 *   3. Come back to the terminal and press ENTER.
 *   4. It prints a list of every menu, button, box and checkbox on that page,
 *      and saves it to page-elements.txt
 *   5. Send that list (or the file) to Claude.
 *
 * You can repeat steps 2-4 as many times as you like in one run - navigate,
 * press Enter, navigate, press Enter. Type "q" then Enter to quit.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const config = require('./config');

const secrets = config.loadSecrets(['username', 'password']);
const OUTPUT_PATH = path.join(__dirname, '..', 'page-elements.txt');

async function main() {
  const browser = await chromium.launch({
    headless: config.headless,
    slowMo: config.slowMo,
    args: ['--start-maximized'],
  });
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(config.navigationTimeout);

  console.log(`[inspect] Opening ${config.loginUrl}`);
  await page.goto(config.loginUrl, { waitUntil: 'domcontentloaded' });

  await dismissPopups(page);

  const usernameField = await findFirstMatch(page, config.selectors.username);
  const passwordField = await findFirstMatch(page, config.selectors.password);
  if (usernameField && passwordField) {
    await usernameField.fill(secrets.username);
    await passwordField.fill(secrets.password);
    console.log('[inspect] Username and password filled in.');
  } else {
    console.log('[inspect] Could not auto-fill login - please type it yourself.');
  }

  console.log('');
  console.log('=========================================================');
  console.log(' In the browser: type the CAPTCHA and click Sign In.');
  console.log(' Then click through to whatever page you want automated.');
  console.log('');
  console.log(' When that page is on screen, come back here and press');
  console.log(' ENTER to capture it. (Type q + ENTER to quit.)');
  console.log('=========================================================');

  let round = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const input = await waitForEnter();
    if (input.trim().toLowerCase() === 'q') break;

    const report = await capture(page, round);
    fs.appendFileSync(OUTPUT_PATH, report, 'utf8');
    console.log(report);
    console.log(`[inspect] Also saved to: ${OUTPUT_PATH}`);
    console.log('');
    console.log(' Navigate to the next page and press ENTER again,');
    console.log(' or type q + ENTER to finish.');
    round += 1;
  }

  await browser.close();
  console.log('[inspect] Browser closed.');
  console.log(`[inspect] Send this file to Claude: ${OUTPUT_PATH}`);
}

/**
 * Reads the live page and describes every element we could realistically need
 * to automate: inputs, buttons, links, dropdowns, radios and checkboxes.
 */
async function capture(page, round) {
  const data = await page.evaluate(() => {
    const visible = (el) => {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden';
    };

    const describe = (el) => ({
      tag: el.tagName.toLowerCase(),
      type: el.getAttribute('type') || '',
      id: el.id || '',
      name: el.getAttribute('name') || '',
      placeholder: el.getAttribute('placeholder') || '',
      value: el.getAttribute('type') === 'password' ? '' : (el.value || '').slice(0, 40),
      text: (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
      ngModel: el.getAttribute('ng-model') || '',
      href: (el.getAttribute('href') || '').slice(0, 60),
    });

    const grab = (selector) =>
      Array.from(document.querySelectorAll(selector)).filter(visible).map(describe);

    return {
      url: window.location.href,
      title: document.title,
      inputs: grab('input:not([type="hidden"]), textarea'),
      selects: grab('select'),
      buttons: grab('button, input[type="submit"], input[type="button"]'),
      links: grab('a[href]'),
    };
  });

  const lines = [];
  lines.push('');
  lines.push('='.repeat(70));
  lines.push(`CAPTURE #${round}`);
  lines.push(`URL:   ${data.url}`);
  lines.push(`TITLE: ${data.title}`);
  lines.push('='.repeat(70));

  const section = (heading, items, format) => {
    lines.push('');
    lines.push(`--- ${heading} (${items.length}) ---`);
    if (items.length === 0) lines.push('  (none)');
    items.forEach((item, i) => lines.push(`  ${i + 1}. ${format(item)}`));
  };

  const attrs = (el) => {
    const parts = [];
    if (el.id) parts.push(`id="${el.id}"`);
    if (el.name) parts.push(`name="${el.name}"`);
    if (el.ngModel) parts.push(`ng-model="${el.ngModel}"`);
    if (el.placeholder) parts.push(`placeholder="${el.placeholder}"`);
    return parts.join(' ') || '(no id/name)';
  };

  section('TEXT BOXES / RADIOS / CHECKBOXES', data.inputs, (el) =>
    `[${el.type || 'text'}] ${attrs(el)}${el.value ? ` value="${el.value}"` : ''}`);
  section('DROPDOWNS', data.selects, attrs);
  section('BUTTONS', data.buttons, (el) => `"${el.text || el.value}" ${attrs(el)}`);
  section('LINKS / MENU ITEMS', data.links, (el) => `"${el.text}" ${attrs(el)} href="${el.href}"`);

  lines.push('');
  return lines.join('\n');
}

/** Closes any "OK" / "Close" style popup that may be covering the page. */
async function dismissPopups(page) {
  for (const name of ['OK', 'Ok', 'Close', 'Continue']) {
    const button = page.getByRole('button', { name, exact: true });
    try {
      await button.waitFor({ state: 'visible', timeout: 2000 });
      await button.click();
      console.log(`[inspect] Closed a popup via the "${name}" button.`);
    } catch {
      // Not present - fine.
    }
  }
}

async function findFirstMatch(page, selectorList) {
  for (const selector of selectorList) {
    const locator = page.locator(selector).first();
    if ((await locator.count()) > 0) return locator;
  }
  return null;
}

function waitForEnter() {
  return new Promise((resolve) => {
    process.stdin.resume();
    process.stdin.once('data', (data) => {
      process.stdin.pause();
      resolve(data.toString());
    });
  });
}

main().catch((err) => {
  console.error('[inspect] Unexpected error:', err);
  process.exitCode = 1;
});
