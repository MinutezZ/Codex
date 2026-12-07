import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const textFields = ['isp', 'title', 'package', 'quota', 'label', 'description', 'protocols', 'location', 'validity', 'restriction'] as const;
    for (const field of textFields) {
      if (typeof body[field] !== 'string' || body[field].trim().length > (field === 'description' ? 400 : 160)) return NextResponse.json({ error: `Check the ${field} field.` }, { status: 400 });
      if (['isp','title','quota','protocols','location'].includes(field) && !body[field].trim()) return NextResponse.json({ error: `${field} cannot be empty.` }, { status: 400 });
    }
    const price = Number(body.price);
    if (!Number.isSafeInteger(price) || price < 0 || price > 10000000) return NextResponse.json({ error: 'Enter a valid LKR price.' }, { status: 400 });
    if (typeof body.enabled !== 'boolean') return NextResponse.json({ error: 'Choose whether this plan is active.' }, { status: 400 });
    if (typeof body.tiered !== 'boolean') return NextResponse.json({ error: 'Choose whether this plan uses price tiers.' }, { status: 400 });
    const features = Array.isArray(body.features) ? body.features.map((feature: unknown) => String(feature).trim()).filter(Boolean).slice(0, 12) : [];
    if (features.some((feature: string) => feature.length > 100)) return NextResponse.json({ error: 'Each feature must be 100 characters or fewer.' }, { status: 400 });
    const database = getDatabase();
    const result = database.prepare(`UPDATE products SET isp=?,title=?,package_name=?,quota=?,price=?,label=?,description=?,protocols=?,location=?,validity=?,restriction=?,features_json=?,enabled=?,uses_tiers=?,updated_at=? WHERE id=?`)
      .run(body.isp.trim(), body.title.trim(), body.package.trim(), body.quota.trim(), price, body.label.trim(), body.description.trim(), body.protocols.trim(), body.location.trim(), body.validity.trim(), body.restriction.trim(), JSON.stringify(features), body.enabled ? 1 : 0, body.tiered ? 1 : 0, Date.now(), context.params.id) as { changes?: number };
    if (!result.changes) return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not save this plan.' }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const result = getDatabase().prepare('DELETE FROM products WHERE id = ?').run(context.params.id) as { changes?: number };
  if (!result.changes) return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
