import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const role = body.role;
    const status = body.status;
    const database = getDatabase();
    const member = database.prepare('SELECT id, role FROM users WHERE id = ?').get(context.params.id);
    if (!member) return NextResponse.json({ error: 'Member not found.' }, { status: 404 });
    if (context.params.id === admin.id && (role === 'member' || status === 'suspended')) return NextResponse.json({ error: 'You cannot remove or suspend your own admin access.' }, { status: 400 });
    if (role !== undefined && !['admin', 'member'].includes(role)) return NextResponse.json({ error: 'Invalid member role.' }, { status: 400 });
    if (status !== undefined && !['active', 'suspended'].includes(status)) return NextResponse.json({ error: 'Invalid member status.' }, { status: 400 });
    if (member.role === 'admin' && (role === 'member' || status === 'suspended')) {
      const admins = Number(database.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND status = 'active'").get().count);
      if (admins <= 1) return NextResponse.json({ error: 'Keep at least one active administrator.' }, { status: 400 });
    }
    database.prepare('UPDATE users SET role = COALESCE(?, role), status = COALESCE(?, status) WHERE id = ?').run(role ?? null, status ?? null, context.params.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not update this member.' }, { status: 400 });
  }
}
