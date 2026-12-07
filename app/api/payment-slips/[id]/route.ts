import { readFile } from 'node:fs/promises';
import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function GET(request: NextRequest, context: { params: { id: string } }) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: 'Sign in to view this slip.' }, { status: 401 });
  const order = getDatabase().prepare('SELECT user_id AS userId, slip_path AS slipPath, slip_mime AS slipMime FROM orders WHERE id = ?').get(context.params.id);
  if (!order || (order.userId !== user.id && user.role !== 'admin')) return NextResponse.json({ error: 'Payment slip not found.' }, { status: 404 });
  try {
    const file = await readFile(order.slipPath as string);
    return new NextResponse(file, { headers: { 'Content-Type': order.slipMime as string, 'Content-Disposition': `inline; filename="payment-slip.${(order.slipMime as string) === 'application/pdf' ? 'pdf' : 'image'}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return NextResponse.json({ error: 'The payment slip is no longer available.' }, { status: 404 });
  }
}
