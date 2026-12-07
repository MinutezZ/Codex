import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const status = body.status;
    const configUri = typeof body.configUri === 'string' ? body.configUri.trim() : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
    let customerMessage = '';
    const database = getDatabase();
    const order = database.prepare('SELECT id, user_id AS userId, total, order_type AS orderType FROM orders WHERE id = ? AND status = \'pending_review\'').get(context.params.id);
    if (!order) return NextResponse.json({ error: 'This request was not found or has already been reviewed.' }, { status: 404 });
    let deliveredValue = '';
    if (status === 'approved') {
      if (order.orderType === 'v2ray' && (!/^(vless|vmess|trojan):\/\//i.test(configUri) || configUri.length > 12000)) return NextResponse.json({ error: 'Enter a valid VLESS, VMess or Trojan configuration link before approving.' }, { status: 400 });
      if (order.orderType === 'gift-card') deliveredValue = `MZ-${randomBytes(5).toString('hex').toUpperCase()}`;
      if (order.orderType === 'v2ray') deliveredValue = configUri;
      customerMessage = order.orderType === 'gift-card' ? 'Payment approved. Your gift card code is ready in your account.' : order.orderType === 'store-credit' ? 'Payment approved. Store credit has been added to your wallet.' : 'Payment approved. Your V2Ray configuration is ready in your Minutez account.';
    } else if (status === 'rejected') {
      if (note.length < 3) return NextResponse.json({ error: 'Add a short reason so the customer knows what to fix.' }, { status: 400 });
      customerMessage = `Payment needs attention: ${note}`;
    } else {
      return NextResponse.json({ error: 'Choose approve or reject.' }, { status: 400 });
    }
    database.exec('BEGIN IMMEDIATE');
    const result = database.prepare(`UPDATE orders SET status = ?, config_uri = ?, admin_note = ?, customer_message = ?, updated_at = ? WHERE id = ? AND status = 'pending_review'`)
      .run(status, status === 'approved' ? deliveredValue : '', note, customerMessage, Date.now(), context.params.id) as { changes?: number };
    if (!result.changes) { database.exec('ROLLBACK'); return NextResponse.json({ error: 'This request was not found or has already been reviewed.' }, { status: 404 }); }
    if (status === 'approved' && order.orderType === 'gift-card') database.prepare('INSERT INTO gift_cards (code, amount, order_id, issued_to, created_at) VALUES (?, ?, ?, ?, ?)').run(deliveredValue, order.total, order.id, order.userId, Date.now());
    if (status === 'approved' && order.orderType === 'store-credit') {
      const wallet = database.prepare('SELECT balance FROM wallets WHERE user_id = ?').get(order.userId) || { balance: 0 };
      const balance = Number(wallet.balance) + Number(order.total);
      database.prepare('UPDATE wallets SET balance = ?, updated_at = ? WHERE user_id = ?').run(balance, Date.now(), order.userId);
      database.prepare('INSERT INTO wallet_transactions (id, user_id, admin_id, kind, amount, balance_after, note, created_at) VALUES (?, ?, ?, \'credit\', ?, ?, ?, ?)').run(randomBytes(16).toString('hex'), order.userId, admin.id, order.total, balance, 'Store credit purchase', Date.now());
    }
    database.exec('COMMIT');
    return NextResponse.json({ ok: true });
  } catch {
    try { getDatabase().exec('ROLLBACK'); } catch { /* Transaction already ended. */ }
    return NextResponse.json({ error: 'Could not update this payment review.' }, { status: 400 });
  }
}
