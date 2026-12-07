import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { findSession, getDatabase, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: 'Sign in before redeeming a gift code.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  if (!/^MZ-[A-F0-9]{10}$/.test(code)) return NextResponse.json({ error: 'Enter a valid Minutez gift code.' }, { status: 400 });
  const database = getDatabase();
  try {
    database.exec('BEGIN IMMEDIATE');
    const gift = database.prepare('SELECT amount FROM gift_cards WHERE code = ? AND redeemed_by IS NULL').get(code);
    if (!gift) { database.exec('ROLLBACK'); return NextResponse.json({ error: 'This gift code is invalid or has already been used.' }, { status: 404 }); }
    const claim = database.prepare('UPDATE gift_cards SET redeemed_by = ?, redeemed_at = ? WHERE code = ? AND redeemed_by IS NULL').run(user.id, Date.now(), code) as { changes?: number };
    if (!claim.changes) { database.exec('ROLLBACK'); return NextResponse.json({ error: 'This gift code has already been used.' }, { status: 409 }); }
    const wallet = database.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(user.id) || { balance: 0 };
    const balance = Number(wallet.balance) + Number(gift.amount);
    database.prepare('UPDATE wallets SET balance = ?, updated_at = ? WHERE user_id = ?').run(balance, Date.now(), user.id);
    database.prepare('INSERT INTO wallet_transactions (id, user_id, admin_id, kind, amount, balance_after, note, created_at) VALUES (?, ?, NULL, \'credit\', ?, ?, ?, ?)')
      .run(randomBytes(16).toString('hex'), user.id, gift.amount, balance, `Redeemed gift card ${code}`, Date.now());
    database.exec('COMMIT');
    return NextResponse.json({ ok: true, amount: Number(gift.amount), balance });
  } catch {
    try { database.exec('ROLLBACK'); } catch { /* No active transaction. */ }
    return NextResponse.json({ error: 'Could not redeem this gift code.' }, { status: 400 });
  }
}
