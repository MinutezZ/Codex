import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { findSession, getDatabase, SESSION_COOKIE } from '@/app/lib/auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const fields = ['isp', 'title', 'quota', 'protocols', 'location'] as const;
    for (const field of fields) {
      if (typeof body[field] !== 'string' || !body[field].trim()) return NextResponse.json({ error: `Enter a ${field === 'isp' ? 'network' : field}.` }, { status: 400 });
      const max = 160;
      if (body[field].trim().length > max) return NextResponse.json({ error: `${field} must be ${max} characters or fewer.` }, { status: 400 });
    }
    const packageName = typeof body.package === 'string' ? body.package.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (packageName.length > 160) return NextResponse.json({ error: 'Compatible ISP package must be 160 characters or fewer.' }, { status: 400 });
    if (description.length > 400) return NextResponse.json({ error: 'Short description must be 400 characters or fewer.' }, { status: 400 });
    const price = Number(body.price);
    if (!Number.isSafeInteger(price) || price < 0 || price > 10000000) return NextResponse.json({ error: 'Enter a valid LKR price.' }, { status: 400 });
    const id = `custom-${randomUUID()}`;
    const now = Date.now();
    getDatabase().prepare(`INSERT INTO products (id, isp, title, package_name, quota, price, label, description, protocols, location, validity, restriction, features_json, enabled, sort_order, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, '', '[]', 1, ?, ?)`)
      .run(id, body.isp.trim(), body.title.trim(), packageName, body.quota.trim(), price, description, body.protocols.trim(), body.location.trim(), typeof body.validity === 'string' ? body.validity.trim().slice(0, 80) : '1 Month', Date.now(), now);
    return NextResponse.json({ product: { id, isp: body.isp.trim(), title: body.title.trim(), package: packageName, quota: body.quota.trim(), price, label: '', description, protocols: body.protocols.trim(), location: body.location.trim(), validity: typeof body.validity === 'string' ? body.validity.trim().slice(0, 80) : '1 Month', restriction: '', features: [], enabled: true, tiered: false, tiers: [] } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not add this plan. Please check the fields and try again.' }, { status: 400 });
  }
}
