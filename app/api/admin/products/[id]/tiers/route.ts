import { NextRequest, NextResponse } from 'next/server';
import { findSession, getDatabase, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    if (!Array.isArray(body.packages) || body.packages.length > 30) return NextResponse.json({ error: 'Add no more than 30 price tiers to one plan.' }, { status: 400 });
    const packages = body.packages.map((item: any) => ({ label: String(item.label || '').trim(), price: Number(item.price), enabled: Boolean(item.enabled) }));
    if (packages.some((item: { label: string; price: number }) => !item.label || item.label.length > 60 || !Number.isSafeInteger(item.price) || item.price < 0 || item.price > 10000000)) return NextResponse.json({ error: 'Each tier needs a name and a valid LKR price.' }, { status: 400 });
    if (new Set(packages.map((item: { label: string }) => item.label.toLocaleLowerCase())).size !== packages.length) return NextResponse.json({ error: 'Tier names must be unique within this plan.' }, { status: 400 });
    const database = getDatabase();
    const product = database.prepare('SELECT id FROM products WHERE id=?').get(context.params.id);
    if (!product) return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
    database.exec('BEGIN IMMEDIATE');
    try {
      database.prepare('DELETE FROM product_data_packages WHERE product_id=?').run(context.params.id);
      const insert = database.prepare('INSERT INTO product_data_packages (product_id,label,price,enabled,sort_order,updated_at) VALUES (?,?,?,?,?,?)');
      packages.forEach((item: { label: string; price: number; enabled: boolean }, index: number) => insert.run(context.params.id, item.label, item.price, item.enabled ? 1 : 0, index, Date.now()));
      database.exec('COMMIT');
    } catch (error) { database.exec('ROLLBACK'); throw error; }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save this plan’s price tiers.' }, { status: 400 });
  }
}
