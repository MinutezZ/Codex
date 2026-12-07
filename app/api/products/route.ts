import { NextResponse } from 'next/server';
import { listProducts } from '@/app/lib/order-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ products: listProducts() }, { headers: { 'Cache-Control': 'no-store' } });
}
