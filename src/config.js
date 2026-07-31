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
};
