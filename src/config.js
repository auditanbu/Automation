/**
 * Shared settings for the EPFO automation scripts.
 * Change values here instead of editing the step scripts.
 */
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

  // Dummy credentials for testing the fill-in logic. Replace with your real
  // establishment ID / username once we're confident the fields are correct.
  dummyUsername: 'TESTUSER123',
  dummyPassword: 'DummyPass@123',

  // How long (ms) to pause after filling the form so you can type the CAPTCHA
  // and click Login yourself.
  captchaPauseMs: 15000,

  // Best-guess selectors for the login form fields, tried in order until one
  // matches. If Step 2 reports "could not find the username field", right-click
  // that field on the real site -> Inspect -> copy the <input> tag and send it
  // to Claude so the selector list here can be corrected.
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
};
