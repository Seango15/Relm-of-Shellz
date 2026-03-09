import { execSync } from 'child_process';
import dotenv from 'dotenv';

// This bootstrap decrypts `.env.enc` using a passphrase available in
// `ENV_DECRYPT_PASSPHRASE` and loads values into `process.env` before
// starting the main app. The passphrase should come from a CI secret or
// user environment — never commit it.

const pass = process.env.ENV_DECRYPT_PASSPHRASE;
if (!pass) {
  console.error('ENV_DECRYPT_PASSPHRASE is not set. Aborting.');
  process.exit(1);
}

let decrypted;
try {
  // Use OpenSSL AES-256-CBC (with PBKDF2). The encrypted file is `.env.enc`.
  // The command reads the decrypted plaintext to stdout so we can parse it
  // without writing plaintext to disk.
  decrypted = execSync(
    `openssl enc -aes-256-cbc -d -pbkdf2 -iter 100000 -salt -pass pass:${pass} -in .env.enc`,
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
} catch (err) {
  console.error('Failed to decrypt .env.enc:', err.message || err);
  process.exit(1);
}

const parsed = dotenv.parse(decrypted);
Object.assign(process.env, parsed);

// Hand off to the main server entrypoint (ES module)
try {
  await import('./index.js');
} catch (err) {
  console.error('Failed to start application:', err);
  process.exit(1);
}
