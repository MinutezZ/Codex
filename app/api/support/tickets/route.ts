import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { findSession, getDatabase, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const categories = new Set(['VPN Connection / Latency', 'Setup & Import', 'Billing & Payments', 'Data & Quota', 'Renewal', 'Other']);
const networks = new Set(['SLT Mobitel (Fiber/ADSL)', 'Dialog Mobile/Router', 'Mobitel', 'Airtel', 'Hutch', 'Other']);

export async function POST(request: NextRequest) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: 'Sign in to submit a support ticket.' }, { status: 401 });
  try {
    const body = await request.json();
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const network = typeof body.network === 'string' ? body.network.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!categories.has(category)) return NextResponse.json({ error: 'Choose a valid ticket category.' }, { status: 400 });
    if (!networks.has(network)) return NextResponse.json({ error: 'Choose a valid ISP network.' }, { status: 400 });
    if (subject.length < 4 || subject.length > 140) return NextResponse.json({ error: 'Subject must be between 4 and 140 characters.' }, { status: 400 });
    if (description.length < 10 || description.length > 3000) return NextResponse.json({ error: 'Description must be between 10 and 3,000 characters.' }, { status: 400 });
    const id = randomUUID();
    const now = Date.now();
    getDatabase().prepare('INSERT INTO support_tickets (id, user_id, category, isp_network, subject, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, user.id, category, network, subject, description, now, now);
    return NextResponse.json({ ticket: { id, status: 'open' } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not submit your ticket. Please try again.' }, { status: 400 });
  }
}
