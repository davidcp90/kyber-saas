import { randomBytes } from 'crypto';
import { existsSync, readFileSync, writeFileSync } from 'fs';

if (existsSync('.env')) {
  console.log('.env already exists — skipping. Delete it to re-run setup.');
  process.exit(0);
}

const secret = randomBytes(32).toString('hex');
const env = readFileSync('.env.example', 'utf8').replace(
  'change-me-to-a-random-32-char-string',
  secret,
);

writeFileSync('.env', env);
console.log('✓ .env created');
console.log('✓ BETTER_AUTH_SECRET generated:', secret);
