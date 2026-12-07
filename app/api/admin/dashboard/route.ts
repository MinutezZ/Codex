import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, findSession, SESSION_COOKIE } from '@/app/lib/auth';
import { listProducts } from '@/app/lib/order-data';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const admin = findSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!admin) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  if (admin.role !== 'admin') return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const database = getDatabase();
  const members = database.prepare(`SELECT u.id, u.name, u.email, u.role, u.status, u.created_at AS createdAt,
    COALESCE(w.balance, 0) AS balance, COALESCE(w.currency, 'LKR') AS currency,
    (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orderCount
    FROM users u LEFT JOIN wallets w ON w.user_id = u.id ORDER BY u.created_at DESC LIMIT 1000`).all();
  const orders = database.prepare(`SELECT o.id, o.user_id AS userId, u.name AS memberName, u.email AS memberEmail,
    o.plan_name AS planName, o.isp, o.data_package AS dataPackage, o.months, o.payment_method AS paymentMethod,
    o.phone, o.email, o.total, o.status, o.customer_message AS customerMessage, o.admin_note AS adminNote,
    o.config_uri AS configUri, o.order_type AS orderType, o.gift_mode AS giftMode, o.created_at AS createdAt, o.updated_at AS updatedAt
    FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 500`).all();
  const supportTickets = database.prepare(`SELECT t.id, t.user_id AS userId, u.name AS memberName, u.email AS memberEmail,
    t.category, t.isp_network AS network, t.subject, t.description, t.status,
    t.created_at AS createdAt, t.updated_at AS updatedAt
    FROM support_tickets t JOIN users u ON u.id = t.user_id ORDER BY t.created_at DESC LIMIT 500`).all();
  const transactions = database.prepare(`SELECT t.id, t.kind, t.amount, t.balance_after AS balanceAfter, t.note,
    t.created_at AS createdAt, u.name AS memberName, u.email AS memberEmail, a.name AS adminName
    FROM wallet_transactions t JOIN users u ON u.id=t.user_id LEFT JOIN users a ON a.id=t.admin_id
    ORDER BY t.created_at DESC LIMIT 100`).all();
  const stats = {
    members: Number(database.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'member'").get().count),
    activeMembers: Number(database.prepare("SELECT COUNT(*) AS count FROM users WHERE status = 'active' AND role = 'member'").get().count),
    pendingOrders: Number(database.prepare("SELECT COUNT(*) AS count FROM orders WHERE status = 'pending_review'").get().count),
    approvedOrders: Number(database.prepare("SELECT COUNT(*) AS count FROM orders WHERE status = 'approved'").get().count),
    walletLiability: Number(database.prepare('SELECT COALESCE(SUM(balance), 0) AS total FROM wallets').get().total),
  };
  const paymentSettings = database.prepare("SELECT value FROM store_settings WHERE key = 'payment_instructions'").get();
  const supportSettings = database.prepare("SELECT value FROM store_settings WHERE key = 'support_whatsapp'").get();
  return NextResponse.json({ stats, members, orders, transactions, supportTickets, products: listProducts(true), paymentInstructions: paymentSettings?.value || '', supportWhatsapp: supportSettings?.value || '' });
}
