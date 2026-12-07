import { NextRequest, NextResponse } from 'next/server';
import { findSession, getDatabase, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const { id } = context.params;
  const body = await request.json().catch(() => null);
  if (!body || !['open', 'resolved'].includes(body.status)) return NextResponse.json({ error: 'Choose open or resolved.' }, { status: 400 });
  const result = getDatabase().prepare('UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?').run(body.status, Date.now(), id) as { changes?: number };
  if (!result.changes) return NextResponse.json({ error: 'Support ticket not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
