import { NextRequest, NextResponse } from 'next/server';
import { findSession, getDatabase, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getUser(request: NextRequest) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return null;
  return getDatabase().prepare('SELECT id, name, email, role, avatar_data AS avatarData, created_at AS createdAt FROM users WHERE id = ?').get(user.id);
}

export async function GET(request: NextRequest) {
  const user = getUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in to view your profile.' }, { status: 401 });
  return NextResponse.json({ user });
}

export async function PATCH(request: NextRequest) {
  const session = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: 'Sign in to update your profile.' }, { status: 401 });
  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const avatarData = typeof body.avatarData === 'string' ? body.avatarData : '';
    if (name.length < 2 || name.length > 80) return NextResponse.json({ error: 'Name must be between 2 and 80 characters.' }, { status: 400 });
    if (avatarData && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(avatarData) || avatarData.length > 450_000)) {
      return NextResponse.json({ error: 'Choose a PNG, JPG or WEBP image under 300 KB.' }, { status: 400 });
    }
    getDatabase().prepare('UPDATE users SET name = ?, avatar_data = ? WHERE id = ?').run(name, avatarData, session.id);
    return NextResponse.json({ user: getUser(request) });
  } catch {
    return NextResponse.json({ error: 'Could not save your profile changes.' }, { status: 400 });
  }
}
