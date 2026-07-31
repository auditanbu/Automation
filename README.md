# EPFO Employer Portal Automation

Playwright + Node.js automation for the "Create Service" workflow on the
Indian EPFO Unified Portal (Employer).

Built incrementally, one verified step at a time.

## One-time setup

You need Node.js 18 or newer. Check with `node -v`.
If you don't have it, install it from https://nodejs.org (pick the LTS version).

Then, from inside this project folder:

```
npm install
npx playwright install chromium
```

## Steps

| Step | What it does | Command |
| --- | --- | --- |
| 1 | Opens a visible browser on the EPFO employer login page | `npm run step1` |

## Notes

- The browser runs **visible on purpose**. The EPFO portal uses a CAPTCHA,
  so a human has to be in the loop.
- Screenshots land in `screenshots/` (ignored by git).
- Settings like the URL and the slow-motion delay live in `src/config.js`.
