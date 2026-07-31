/**
 * SETUP - Save your login and member details to a LOCAL file.
 *
 * Run with:   npm.cmd run setup
 *
 * This asks you a few questions in the terminal and writes the answers to
 * secrets.local.json in this folder.
 *
 * IMPORTANT: secrets.local.json is listed in .gitignore, so it NEVER gets
 * uploaded to GitHub and is never shared with anyone. It stays on your PC.
 *
 * Re-run this any time you need to change a value (for example after you
 * change your EPFO password).
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const SECRETS_PATH = path.join(__dirname, '..', 'secrets.local.json');

const QUESTIONS = [
  { key: 'username', label: 'EPFO Username', secret: false },
  { key: 'password', label: 'EPFO Password', secret: true },
  { key: 'memberName', label: 'Member name (e.g. Vasanthi)', secret: false },
  { key: 'uan', label: 'UAN number', secret: false },
  { key: 'aadhaar', label: 'Aadhaar number', secret: true },
  { key: 'dateOfBirth', label: 'Date of birth (DD/MM/YYYY)', secret: false },
];

async function main() {
  console.log('');
  console.log('=========================================================');
  console.log(' EPFO automation - one-time setup');
  console.log('');
  console.log(' Your answers are saved to secrets.local.json on THIS PC.');
  console.log(' That file is git-ignored: it is never uploaded to GitHub');
  console.log(' and never leaves your machine.');
  console.log('');
  console.log(' Press Enter without typing to keep an existing value.');
  console.log('=========================================================');
  console.log('');

  const existing = loadExisting();
  const answers = { ...existing };

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  for (const q of QUESTIONS) {
    const current = existing[q.key];
    const hint = current ? ` [currently: ${mask(current, q.secret)}]` : '';
    const value = await ask(rl, `${q.label}${hint}: `, q.secret);
    if (value.trim() !== '') {
      answers[q.key] = value.trim();
    }
  }

  rl.close();

  const missing = QUESTIONS.filter((q) => !answers[q.key]).map((q) => q.label);
  if (missing.length > 0) {
    console.log('');
    console.log(`[setup] Note: still empty -> ${missing.join(', ')}`);
    console.log('[setup] Re-run "npm.cmd run setup" later to fill them in.');
  }

  fs.writeFileSync(SECRETS_PATH, JSON.stringify(answers, null, 2) + '\n', {
    encoding: 'utf8',
    mode: 0o600,
  });

  console.log('');
  console.log(`[setup] Saved to: ${SECRETS_PATH}`);
  console.log('[setup] Done. You can now run the step scripts.');
}

function loadExisting() {
  try {
    return JSON.parse(fs.readFileSync(SECRETS_PATH, 'utf8'));
  } catch {
    return {};
  }
}

/** Shows only the last 4 characters of a sensitive value. */
function mask(value, isSecret) {
  if (!isSecret) return value;
  if (value.length <= 4) return '****';
  return '*'.repeat(value.length - 4) + value.slice(-4);
}

/**
 * Asks one question. For secret answers, keystrokes are hidden so the value
 * never appears on screen (and so it never ends up in a screenshot).
 */
function ask(rl, prompt, isSecret) {
  return new Promise((resolve) => {
    if (!isSecret) {
      rl.question(prompt, resolve);
      return;
    }

    const onData = (chunk) => {
      // Redraw the prompt without echoing what was typed.
      const text = chunk.toString();
      if (text.includes('\n') || text.includes('\r')) return;
      readline.clearLine(process.stdout, 0);
      readline.cursorTo(process.stdout, 0);
      process.stdout.write(prompt);
    };

    process.stdin.on('data', onData);
    rl.question(prompt, (answer) => {
      process.stdin.removeListener('data', onData);
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

main().catch((err) => {
  console.error('[setup] Unexpected error:', err);
  process.exitCode = 1;
});
