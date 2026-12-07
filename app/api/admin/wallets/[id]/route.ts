import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const kind = body.kind;
    const amount = Number(body.amount);
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';
    if (!['credit', 'debit'].includes(kind) || !Number.isSafeInteger(amount) || amount <= 0 || amount > 10000000) return NextResponse.json({ error: 'Enter a valid wallet adjustment.' }, { status: 400 });
    if (note.length < 3) return NextResponse.json({ error: 'Add a reason for this wallet adjustment.' }, { status: 400 });
    const database = getDatabase();
    database.exec('BEGIN IMMEDIATE');
    try {
      const wallet = database.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(context.params.id);
      if (!wallet) { database.exec('ROLLBACK'); return NextResponse.json({ error: 'Member wallet not found.' }, { status: 404 }); }
      const nextBalance = Number(wallet.balance) + (kind === 'credit' ? amount : -amount);
      if (nextBalance < 0) { database.exec('ROLLBACK'); return NextResponse.json({ error: 'Wallet balance cannot go below zero.' }, { status: 400 }); }
      const now = Date.now();
      database.prepare('UPDATE wallets SET balance = ?, updated_at = ? WHERE user_id = ?').run(nextBalance, now, context.params.id);
      database.prepare('INSERT INTO wallet_transactions (id, user_id, admin_id, kind, amount, balance_after, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(randomUUID(), context.params.id, admin.id, kind, amount, nextBalance, note, now);
      database.exec('COMMIT');
      return NextResponse.json({ ok: true, balance: nextBalance });
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  } catch {
    return NextResponse.json({ error: 'Could not update this wallet.' }, { status: 400 });
  }
}
