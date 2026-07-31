# EPFO Employer Portal Automation

Playwright + Node.js automation for the "Create Service" workflow on the
Indian EPFO Unified Portal (Employer).

Built incrementally, one verified step at a time.

## One-time setup

You need Node.js 18 or newer. Check with `node -v`.
If you don't have it, install it from https://nodejs.org (pick the LTS version).

Then, from inside this project folder:

```
npm.cmd install
npx.cmd playwright install chromium
```

### Windows / PowerShell note

Use `npm.cmd` and `npx.cmd` (not plain `npm` / `npx`) in PowerShell.

By default PowerShell refuses to run `.ps1` script files, and npm ships one,
so plain `npm` fails with:

```
npm.ps1 cannot be loaded because running scripts is disabled on this system.
```

The `.cmd` versions are unaffected, so `npm.cmd` works with no system changes.
If you'd rather type plain `npm`, run this once and answer `Y`:

```
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

On macOS and Linux, drop the `.cmd` - plain `npm` and `npx` are correct there.

## Steps

| Step | What it does | Command |
| --- | --- | --- |
| 1 | Opens a visible browser on the EPFO employer login page | `npm.cmd run step1` |
| 2 | Fills dummy username/password, pauses 15s for you to enter the CAPTCHA and click Login | `npm.cmd run step2` |

## Notes

- The browser runs **visible on purpose**. The EPFO portal uses a CAPTCHA,
  so a human has to be in the loop.
- Screenshots land in `screenshots/` (ignored by git).
- Settings like the URL and the slow-motion delay live in `src/config.js`.
