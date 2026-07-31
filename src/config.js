/**
 * Shared settings for the EPFO automation scripts.
 * Change values here instead of editing the step scripts.
 *
 * NOTE: real credentials and member data do NOT live here. They live in
 * secrets.local.json, which is git-ignored. Run "npm.cmd run setup" to fill
 * that in. See loadSecrets() at the bottom of this file.
 */

const fs = require('fs');
const path = require('path');

module.exports = {
  // EPFO Unified Portal - Employer login page
  loginUrl: 'https://unifiedportal-emp.epfindia.gov.in/epfo/',

  // Show the browser window (must stay true - this workflow needs a human for the CAPTCHA)
  headless: false,

  // Milliseconds of delay Playwright adds between actions, so you can watch what it does.
  // Set to 0 once everything is proven and you want it to run fast.
  slowMo: 250,

  // How long to wait for the page to load before giving up (milliseconds)
  navigationTimeout: 60000,

  // --- Step 2: login ---

  // How long (ms) the script will wait for you to type the CAPTCHA and click
  // Sign In. It stops waiting as soon as login succeeds, so a generous value
  // here costs nothing - it just means you are never rushed.
  loginWaitMs: 180000,

  // Best-guess selectors for the login form fields, tried in order until one
  // matches. If a step reports "could not find the X field", right-click that
  // field on the real site -> Inspect -> copy the <input> tag and send it to
  // Claude so the selector list here can be corrected.
  selectors: {
    username: [
      '#userId',
      '#username',
      'input[name="userId"]',
      'input[name="username"]',
      'input[placeholder*="User" i]',
    ],
    password: [
      '#password',
      'input[name="password"]',
      'input[type="password"]',
    ],
  },

  loadSecrets,
};

/**
 * Reads secrets.local.json (git-ignored, created by "npm.cmd run setup").
 * Exits with a clear message if it is missing or incomplete, rather than
 * letting a script fail later with a confusing error.
 *
 * @param {string[]} required - keys that must be present, e.g. ['username','password']
 */
function loadSecrets(required = []) {
  const secretsPath = path.join(__dirname, '..', 'secrets.local.json');

  let secrets;
  try {
    secrets = JSON.parse(fs.readFileSync(secretsPath, 'utf8'));
  } catch {
    console.error('');
    console.error('=========================================================');
    console.error(' No credentials found.');
    console.error('');
    console.error(' Run this first, and answer the questions:');
    console.error('');
    console.error('     npm.cmd run setup');
    console.error('=========================================================');
    process.exit(1);
  }

  const missing = required.filter((key) => !secrets[key]);
  if (missing.length > 0) {
    console.error('');
    console.error('=========================================================');
    console.error(` These values are missing: ${missing.join(', ')}`);
    console.error('');
    console.error(' Run this and fill them in:');
    console.error('');
    console.error('     npm.cmd run setup');
    console.error('=========================================================');
    process.exit(1);
  }

  return secrets;
}
