import { randomBytes, scryptSync } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const email = process.env.MINUTEZ_ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.MINUTEZ_ADMIN_PASSWORD;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Set MINUTEZ_ADMIN_EMAIL to a valid address before running this command.');
  process.exit(1);
}
if (!password || password.length < 12 || password.length > 128) {
  console.error('Set MINUTEZ_ADMIN_PASSWORD to a password with 12–128 characters before running this command.');
  process.exit(1);
}

const dataDir = path.join(process.cwd(), '.minutez-data');
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(path.join(dataDir, 'auth.sqlite'));
db.exec(`CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member',
  status TEXT NOT NULL DEFAULT 'active', created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS wallets (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance INTEGER NOT NULL DEFAULT 0 CHECK(balance >= 0), currency TEXT NOT NULL DEFAULT 'LKR', updated_at INTEGER NOT NULL
);`);
const columns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
if (!columns.includes('role')) db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member'");
if (!columns.includes('status')) db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
if (existing) {
  const salt = randomBytes(16).toString('hex');
  const passwordHash = scryptSync(password, salt, 64).toString('hex');
  db.prepare("UPDATE users SET role = 'admin', status = 'active', password_hash = ?, salt = ? WHERE id = ?").run(passwordHash, salt, existing.id);
  db.prepare('INSERT OR IGNORE INTO wallets (user_id, balance, updated_at) VALUES (?, 0, ?)').run(existing.id, Date.now());
  console.log(`Admin access enabled and password updated for ${email}.`);
} else {
  const salt = randomBytes(16).toString('hex');
  const passwordHash = scryptSync(password, salt, 64).toString('hex');
  const id = randomBytes(16).toString('hex');
  const now = Date.now();
  db.prepare("INSERT INTO users (id, name, email, password_hash, salt, role, status, created_at) VALUES (?, ?, ?, ?, ?, 'admin', 'active', ?)")
    .run(id, 'Minutez Admin', email, passwordHash, salt, now);
  db.prepare('INSERT INTO wallets (user_id, balance, updated_at) VALUES (?, 0, ?)').run(id, now);
  console.log(`Admin account created for ${email}.`);
}
db.close();
