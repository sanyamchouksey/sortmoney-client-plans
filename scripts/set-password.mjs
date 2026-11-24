/* Sets (or changes) the password for one client's plan:   node scripts/set-password.mjs <client>
   It asks for the password without showing it, then saves only a salted fingerprint of it (PBKDF2-SHA256) in
   server/passwords.js. The password itself is never saved anywhere. Commit and push to put it live.
   Changing a password signs everyone out of that plan. */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const ITERATIONS = 30000;   // keeps the check fast enough for Cloudflare's free plan
const id = (process.argv[2] || '').toLowerCase();
if (!/^[a-z0-9-]+$/.test(id)) { console.error('Usage: node scripts/set-password.mjs <client>   (for example yashkarwa)'); process.exit(1); }

function ask(q) {
  if (process.env.PLAN_PASSWORD) return Promise.resolve(process.env.PLAN_PASSWORD);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = s => { if (s.startsWith(q)) rl.output.write(q); };   // don't echo what is typed
  return new Promise(r => rl.question(q, a => { rl.close(); process.stdout.write('\n'); r(a); }));
}

const password = await ask(`Password for /${id}: `);
if (password.length < 8) { console.error('Please use at least 8 characters.'); process.exit(1); }
const salt = crypto.randomBytes(16).toString('hex');
const hash = crypto.pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256').toString('hex');

const file = path.join(import.meta.dirname, '..', 'server', 'passwords.js');
const m = fs.readFileSync(file, 'utf8').match(/export const PASSWORDS = (\{[\s\S]*?\n\});/);
const all = m ? JSON.parse(m[1]) : {};
all[id] = { salt, iterations: ITERATIONS, hash };
fs.writeFileSync(file, `/* Each client plan's password, kept only as a salted fingerprint (PBKDF2-SHA256): the passwords themselves
   are never stored. Set or change one with:  node scripts/set-password.mjs <client>
   A plan that is not listed here is "not found" online. */

export const PASSWORDS = ${JSON.stringify(all, null, 2)};
`);
console.log(`Saved the password fingerprint for /${id} in server/passwords.js. Commit and push to put it live.`);
