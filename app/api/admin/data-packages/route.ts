import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    if (!Array.isArray(body.packages) || body.packages.length < 1 || body.packages.length > 30) return NextResponse.json({ error: 'Keep between 1 and 30 data options.' }, { status: 400 });
    const packages = body.packages.map((item: any) => ({ label: String(item.label || '').trim(), price: Number(item.price), enabled: Boolean(item.enabled) }));
    if (packages.some((item: { label: string; price: number }) => !item.label || item.label.length > 60 || !Number.isSafeInteger(item.price) || item.price < 0 || item.price > 10000000)) return NextResponse.json({ error: 'Each data option needs a name and valid LKR price.' }, { status: 400 });
    if (new Set(packages.map((item: { label: string }) => item.label.toLowerCase())).size !== packages.length) return NextResponse.json({ error: 'Data option names must be unique.' }, { status: 400 });
    const database = getDatabase();
    database.exec('BEGIN IMMEDIATE');
    try {
      database.exec('DELETE FROM data_packages');
      const insert = database.prepare('INSERT INTO data_packages (label,price,enabled,sort_order,updated_at) VALUES (?,?,?,?,?)');
      packages.forEach((item: { label: string; price: number; enabled: boolean }, index: number) => insert.run(item.label, item.price, item.enabled ? 1 : 0, index, Date.now()));
      database.exec('COMMIT');
    } catch (error) { database.exec('ROLLBACK'); throw error; }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not save data package options.' }, { status: 400 });
  }
}
