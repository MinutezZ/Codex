import { NextRequest, NextResponse } from 'next/server';
import { createUser, findSession, issueSession, revokeSession, verifyUser, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 60 * 60 * 24 * 30 };

export async function GET(request: NextRequest) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  return NextResponse.json({ user });
}

export async function POST(request: NextRequest, context: { params: { action: string } }) {
  try {
    const body = await request.json();
    if (context.params.action !== 'signin' && context.params.action !== 'signup') return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const user = context.params.action === 'signup'
      ? await createUser(typeof body.name === 'string' ? body.name : '', email, password)
      : await verifyUser(email, password);
    if (!user) return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 });
    const session = issueSession(user.id);
    const response = NextResponse.json({ user: { name: user.name, email: user.email } });
    response.cookies.set(SESSION_COOKIE, session.token, { ...cookieOptions, expires: new Date(session.expiresAt) });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to complete sign in.';
    const status = /already exists|valid email|password must|enter your name/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: status === 500 ? 'Unable to complete sign in. Please try again.' : message }, { status });
  }
}

export async function DELETE(request: NextRequest) {
  revokeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, '', { ...cookieOptions, maxAge: 0 });
  return response;
}
