import { NextResponse } from 'next/server';
import { getDatabase } from '@/app/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const settings = getDatabase().prepare("SELECT key, value FROM store_settings WHERE key IN ('payment_instructions', 'support_whatsapp')").all() as { key: string; value: string }[];
  const values = Object.fromEntries(settings.map((setting) => [setting.key, setting.value]));
  return NextResponse.json({ paymentInstructions: values.payment_instructions || '', supportWhatsapp: values.support_whatsapp || '' }, { headers: { 'Cache-Control': 'no-store' } });
}
