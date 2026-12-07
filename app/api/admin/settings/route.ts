import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const paymentInstructions = typeof body.paymentInstructions === 'string' ? body.paymentInstructions.trim() : '';
    const supportWhatsapp = typeof body.supportWhatsapp === 'string' ? body.supportWhatsapp.replace(/[^0-9]/g, '') : '';
    if (paymentInstructions.length > 2000) return NextResponse.json({ error: 'Payment instructions must be 2,000 characters or fewer.' }, { status: 400 });
    if (supportWhatsapp && (supportWhatsapp.length < 9 || supportWhatsapp.length > 15)) return NextResponse.json({ error: 'Enter a WhatsApp number with country code, using 9–15 digits.' }, { status: 400 });
    getDatabase().prepare(`INSERT INTO store_settings (key, value, updated_at) VALUES ('payment_instructions', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).run(paymentInstructions, Date.now());
    if (Object.prototype.hasOwnProperty.call(body, 'supportWhatsapp')) getDatabase().prepare(`INSERT INTO store_settings (key, value, updated_at) VALUES ('support_whatsapp', ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).run(supportWhatsapp, Date.now());
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not save payment instructions.' }, { status: 400 });
  }
}
