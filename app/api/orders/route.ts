import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';
import { priceOrder } from '@/app/lib/order-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const maxSlipBytes = 5 * 1024 * 1024;

function fileType(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { ext: 'png', mime: 'image/png' };
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  if (bytes.subarray(0, 5).toString() === '%PDF-') return { ext: 'pdf', mime: 'application/pdf' };
  return null;
}

export async function GET(request: NextRequest) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: 'Sign in to view your account.' }, { status: 401 });
  const database = getDatabase();
  const orders = database.prepare('SELECT id, plan_name AS planName, isp, data_package AS dataPackage, months, payment_method AS paymentMethod, total, status, customer_message AS customerMessage, admin_note AS adminNote, config_uri AS configUri, order_type AS orderType, created_at AS createdAt, updated_at AS updatedAt FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').all(user.id);
  const wallet = database.prepare('SELECT balance, currency FROM wallets WHERE user_id = ?').get(user.id) || { balance: 0, currency: 'LKR' };
  const transactions = database.prepare('SELECT id, kind, amount, balance_after AS balanceAfter, note, created_at AS createdAt FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(user.id);
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, wallet, transactions, orders });
}

export async function POST(request: NextRequest) {
  const user = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: 'Sign in before submitting payment.' }, { status: 401 });
  try {
    const form = await request.formData();
    const planId = String(form.get('planId') || '');
    const dataPackage = String(form.get('dataPackage') || '');
    const months = Number(form.get('months'));
    const method = String(form.get('paymentMethod') || '');
    const phone = String(form.get('phone') || '').trim();
    const email = String(form.get('email') || '').trim().toLowerCase();
    const coupon = String(form.get('coupon') || '').trim().slice(0, 60);
    const requestedOrderType = String(form.get('orderType') || 'v2ray');
    const giftAmount = Number(form.get('giftAmount'));
    const slip = form.get('slip');
    if (!['Bank transfer', 'eZ Cash', 'Card'].includes(method)) return NextResponse.json({ error: 'Select a supported payment method.' }, { status: 400 });
    if (!/^\+?[0-9 ()-]{8,20}$/.test(phone)) return NextResponse.json({ error: 'Enter a valid WhatsApp number.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    if (!(slip instanceof File) || slip.size < 1 || slip.size > maxSlipBytes) return NextResponse.json({ error: 'Attach a payment slip under 5 MB.' }, { status: 400 });
    const bytes = Buffer.from(await slip.arrayBuffer());
    const type = fileType(bytes);
    if (!type) return NextResponse.json({ error: 'Slip must be a PNG, JPG, WEBP or PDF file.' }, { status: 400 });
    const paymentDetails = getDatabase().prepare("SELECT value FROM store_settings WHERE key = 'payment_instructions'").get();
    if (!paymentDetails?.value) return NextResponse.json({ error: 'Store payment instructions are not set up yet. Please contact Minutez Store support.' }, { status: 409 });
    if (!['v2ray', 'gift-card', 'store-credit'].includes(requestedOrderType)) return NextResponse.json({ error: 'Select a valid purchase type.' }, { status: 400 });
    const isGiftPurchase = requestedOrderType !== 'v2ray';
    if (isGiftPurchase && (!Number.isInteger(giftAmount) || giftAmount < 100 || giftAmount > 50000)) return NextResponse.json({ error: 'Choose an amount between Rs. 100 and Rs. 50,000.' }, { status: 400 });
    const pricing = isGiftPurchase
      ? { plan: { title: requestedOrderType === 'gift-card' ? `Gift Card Amount: Rs. ${giftAmount.toLocaleString('en-LK')}` : `Store Credit: Rs. ${giftAmount.toLocaleString('en-LK')}`, isp: requestedOrderType === 'gift-card' ? 'Gift Card' : 'Store Credit' }, total: giftAmount }
      : priceOrder(planId, dataPackage, months);
    const id = randomUUID();
    const now = Date.now();
    const folder = path.join(process.cwd(), '.minutez-data', 'payment-slips');
    await mkdir(folder, { recursive: true, mode: 0o700 });
    const slipPath = path.join(folder, `${id}.${type.ext}`);
    await writeFile(slipPath, bytes, { flag: 'wx', mode: 0o600 });
    try {
      getDatabase().prepare(`INSERT INTO orders (id, user_id, plan_id, plan_name, isp, data_package, months, payment_method, phone, email, total, slip_path, slip_mime, status, customer_message, admin_note, config_uri, order_type, gift_mode, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?, '', '', ?, ?, ?, ?)`)
        .run(id, user.id, isGiftPurchase ? requestedOrderType : planId, pricing.plan.title, pricing.plan.isp, isGiftPurchase ? `Rs. ${giftAmount.toLocaleString('en-LK')}` : dataPackage, isGiftPurchase ? 1 : months, method, phone, email, pricing.total, slipPath, type.mime,
          isGiftPurchase ? (requestedOrderType === 'gift-card' ? 'Payment slip received. Please stay signed in while our team reviews your payment and prepares your gift card code.' : 'Payment slip received. Please stay signed in while our team reviews your payment and adds store credit to your wallet.') : 'Payment slip received. Please stay signed in while our team reviews your payment and prepares your V2Ray configuration.', requestedOrderType, isGiftPurchase ? requestedOrderType : '', now, now);
    } catch (error) {
      await unlink(slipPath).catch(() => undefined);
      throw error;
    }
    return NextResponse.json({ order: { id, total: pricing.total, status: 'pending_review' } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not submit this payment.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
