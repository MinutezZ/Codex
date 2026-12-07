import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { defaultProducts, defaultSltDataPackages } from '@/app/data/product-catalog';

type Statement = { run: (...values: unknown[]) => unknown; get: (...values: unknown[]) => any; all: (...values: unknown[]) => any[] };
type Database = { exec: (sql: string) => void; prepare: (sql: string) => Statement };
const DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (path: string) => Database }).DatabaseSync;
export const SESSION_COOKIE = 'minutez_session';

let database: Database | undefined;
function db() {
  if (database) return database;
  const folder = path.join(process.cwd(), '.minutez-data');
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  database = new DatabaseSync(path.join(folder, 'auth.sqlite'));
  database.exec(`PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL, salt TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'member', status TEXT NOT NULL DEFAULT 'active', avatar_data TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS wallets (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, balance INTEGER NOT NULL DEFAULT 0 CHECK(balance >= 0), currency TEXT NOT NULL DEFAULT 'LKR', updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS store_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, isp TEXT NOT NULL, title TEXT NOT NULL, package_name TEXT NOT NULL, quota TEXT NOT NULL, price INTEGER NOT NULL CHECK(price >= 0), label TEXT NOT NULL DEFAULT '', description TEXT NOT NULL, protocols TEXT NOT NULL, location TEXT NOT NULL, validity TEXT NOT NULL DEFAULT '', restriction TEXT NOT NULL DEFAULT '', features_json TEXT NOT NULL DEFAULT '[]', enabled INTEGER NOT NULL DEFAULT 1, uses_tiers INTEGER NOT NULL DEFAULT 0, sort_order INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS data_packages (label TEXT PRIMARY KEY, price INTEGER NOT NULL CHECK(price >= 0), enabled INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS product_data_packages (product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE, label TEXT NOT NULL, price INTEGER NOT NULL CHECK(price >= 0), enabled INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY(product_id, label));
    CREATE TABLE IF NOT EXISTS wallet_transactions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, admin_id TEXT REFERENCES users(id), kind TEXT NOT NULL CHECK(kind IN ('credit','debit')), amount INTEGER NOT NULL CHECK(amount > 0), balance_after INTEGER NOT NULL, note TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), plan_id TEXT NOT NULL, plan_name TEXT NOT NULL, isp TEXT NOT NULL, data_package TEXT NOT NULL, months INTEGER NOT NULL, payment_method TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, total INTEGER NOT NULL, slip_path TEXT NOT NULL, slip_mime TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending_review' CHECK(status IN ('pending_review','approved','rejected')), customer_message TEXT NOT NULL, admin_note TEXT NOT NULL DEFAULT '', config_uri TEXT NOT NULL DEFAULT '', order_type TEXT NOT NULL DEFAULT 'v2ray', gift_mode TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS gift_cards (code TEXT PRIMARY KEY, amount INTEGER NOT NULL CHECK(amount > 0), order_id TEXT NOT NULL UNIQUE REFERENCES orders(id), issued_to TEXT NOT NULL REFERENCES users(id), redeemed_by TEXT REFERENCES users(id), redeemed_at INTEGER, created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS support_tickets (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, category TEXT NOT NULL, isp_network TEXT NOT NULL, subject TEXT NOT NULL, description TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')), created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS orders_review_queue ON orders(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS orders_user_history ON orders(user_id, created_at DESC);`);
  const userColumns = database.prepare('PRAGMA table_info(users)').all().map((column: { name: string }) => column.name);
  if (!userColumns.includes('role')) database.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'member'");
  if (!userColumns.includes('status')) database.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  if (!userColumns.includes('avatar_data')) database.exec("ALTER TABLE users ADD COLUMN avatar_data TEXT NOT NULL DEFAULT ''");
  const orderColumns = database.prepare('PRAGMA table_info(orders)').all().map((column: { name: string }) => column.name);
  if (!orderColumns.includes('order_type')) database.exec("ALTER TABLE orders ADD COLUMN order_type TEXT NOT NULL DEFAULT 'v2ray'");
  if (!orderColumns.includes('gift_mode')) database.exec("ALTER TABLE orders ADD COLUMN gift_mode TEXT NOT NULL DEFAULT ''");
  const productColumns = database.prepare('PRAGMA table_info(products)').all().map((column: { name: string }) => column.name);
  if (!productColumns.includes('uses_tiers')) database.exec('ALTER TABLE products ADD COLUMN uses_tiers INTEGER NOT NULL DEFAULT 0');
  database.exec("INSERT OR IGNORE INTO wallets (user_id, balance, updated_at) SELECT id, 0, created_at FROM users");
  const seedProduct = database.prepare(`INSERT OR IGNORE INTO products (id, isp, title, package_name, quota, price, label, description, protocols, location, validity, restriction, features_json, enabled, sort_order, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  defaultProducts.forEach((product, index) => seedProduct.run(product.id, product.isp, product.title, product.package, product.quota, product.price, product.label || '', product.description, product.protocols, product.location, product.validity || '', product.restriction || '', JSON.stringify(product.features || []), product.enabled === false ? 0 : 1, index, Date.now()));
  database.prepare("UPDATE products SET features_json = replace(features_json, ?, ?), updated_at = ? WHERE id = 'slt-netflix' AND features_json LIKE ?")
    .run('Works with 1990 Netflix Package', 'Works with 1080p Netflix Package', Date.now(), '%Works with 1990 Netflix Package%');
  const samplePlanCleanup = database.prepare("SELECT value FROM store_settings WHERE key = 'sample_plan_cleanup_v1'").get();
  if (!samplePlanCleanup) {
    database.prepare("DELETE FROM products WHERE id IN ('dialog-zoom','dialog-work','mobitel-social','airtel-tiktok','hutch-study')").run();
    database.prepare("INSERT INTO store_settings (key, value, updated_at) VALUES ('sample_plan_cleanup_v1', 'done', ?)").run(Date.now());
  }
  const seedDataPackage = database.prepare('INSERT OR IGNORE INTO data_packages (label, price, enabled, sort_order, updated_at) VALUES (?, ?, 1, ?, ?)');
  defaultSltDataPackages.forEach((option, index) => seedDataPackage.run(option.label, option.price, index, Date.now()));
  const tierMigration = database.prepare("SELECT value FROM store_settings WHERE key = 'product_tiers_migration_v1'").get();
  if (!tierMigration) {
    database.prepare(`UPDATE products SET uses_tiers=1 WHERE id IN ('slt-zoom','slt-netflix')`).run();
    database.prepare(`INSERT OR IGNORE INTO product_data_packages (product_id,label,price,enabled,sort_order,updated_at)
      SELECT p.id,d.label,d.price,d.enabled,d.sort_order,d.updated_at FROM products p CROSS JOIN data_packages d
      WHERE p.id IN ('slt-zoom','slt-netflix')`).run();
    database.prepare("INSERT INTO store_settings (key, value, updated_at) VALUES ('product_tiers_migration_v1', 'done', ?)").run(Date.now());
  }
  return database;
}
export function getDatabase() { return db(); }

const derive = (password: string, salt: string) => new Promise<Buffer>((resolve, reject) => {
  scryptCallback(password, salt, 64, (error, key) => error ? reject(error) : resolve(key as Buffer));
});
export async function createUser(name: string, email: string, password: string) {
  const database = db();
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) throw new Error('Enter a valid email address.');
  if (password.length < 8 || password.length > 128) throw new Error('Password must be between 8 and 128 characters.');
  if (name.trim().length < 2 || name.trim().length > 80) throw new Error('Enter your name (2–80 characters).');
  const salt = randomBytes(16).toString('hex');
  const hash = (await derive(password, salt)).toString('hex');
  const id = randomBytes(16).toString('hex');
  try {
    database.prepare('INSERT INTO users (id, name, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, name.trim(), normalizedEmail, hash, salt, Date.now());
    database.prepare('INSERT INTO wallets (user_id, balance, updated_at) VALUES (?, 0, ?)').run(id, Date.now());
  } catch (error) {
    if (String(error).includes('UNIQUE')) throw new Error('An account with this email already exists.');
    throw error;
  }
  return { id, name: name.trim(), email: normalizedEmail };
}

export async function verifyUser(email: string, password: string) {
  const user = db().prepare("SELECT id, name, email, password_hash, salt, role FROM users WHERE email = ? AND status = 'active'").get(email.trim().toLowerCase());
  if (!user) {
    await derive(password, 'minutez-store-auth-timing-padding');
    return null;
  }
  const actual = await derive(password, user.salt);
  const expected = Buffer.from(user.password_hash, 'hex');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  return { id: user.id as string, name: user.name as string, email: user.email as string, role: user.role as string };
}

export function issueSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const database = db();
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  database.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(tokenHash, userId, expiresAt);
  return { token, expiresAt };
}

export function findSession(token?: string | null) {
  if (!token) return null;
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const row = db().prepare("SELECT users.id, users.name, users.email, users.role FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ? AND users.status = 'active'").get(tokenHash, Date.now());
  return row ? { id: row.id as string, name: row.name as string, email: row.email as string, role: row.role as string } : null;
}

export function revokeSession(token?: string | null) {
  if (!token) return;
  db().prepare('DELETE FROM sessions WHERE token_hash = ?').run(createHash('sha256').update(token).digest('hex'));
}
