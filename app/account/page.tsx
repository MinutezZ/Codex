'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { Check, Clock3, Copy, Wallet } from 'lucide-react';

type Order = { id: string; planName: string; isp: string; dataPackage: string; months: number; paymentMethod: string; total: number; status: string; customerMessage: string; adminNote: string; configUri: string; orderType: string; createdAt: number };
type AccountData = { user: { id: string; name: string; email: string; role: string }; wallet: { balance: number; currency: string }; transactions: { id: string; kind: string; amount: number; balanceAfter: number; note: string; createdAt: number }[]; orders: Order[] };

function AccountContent() {
  const params = useSearchParams();
  const [data, setData] = useState<AccountData | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/orders', { cache: 'no-store' });
      if (response.status === 401) { window.location.replace('/login?next=%2Faccount'); return; }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load your account.');
      setData(result);
      setError('');
    } catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Could not refresh your account.'); }
  }, []);

  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 15000); return () => window.clearInterval(timer); }, [load]);
  const copyConfig = async (order: Order) => {
    try { await navigator.clipboard.writeText(order.configUri); setCopied(order.id); window.setTimeout(() => setCopied(''), 1800); }
    catch { setError('Could not copy the configuration. Select and copy it manually.'); }
  };

  const submitted = params.get('submitted');
  const pending = data?.orders.some((order) => order.id === submitted && order.status === 'pending_review');
  return <main className="min-h-screen bg-[var(--canvas)] pt-24 text-white"><div className="shell max-w-5xl py-9 sm:py-12"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[9px] font-semibold uppercase tracking-[.22em] text-accent-bright">Member area</p><h1 className="mt-2 text-3xl font-bold tracking-tight">My account</h1><p className="mt-2 text-xs text-slate-500">Orders, V2Ray delivery and wallet activity.</p></div><button onClick={() => void load()} className="rounded-xl border border-white/[.1] bg-white/[.035] px-3 py-2 text-[10px] font-semibold text-slate-300 hover:bg-white/[.07]">Refresh status</button></div>
      {pending && <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[.06] p-4"><Clock3 size={17} className="mt-0.5 shrink-0 text-amber-200"/><div><p className="text-xs font-semibold text-amber-100">Slip received — please stay signed in</p><p className="mt-1 text-[10px] leading-5 text-amber-100/65">An admin is reviewing your payment. We’ll update this page when it’s approved and your configuration link is ready.</p></div></div>}
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-500/[.07] p-3 text-xs text-red-200">{error}</p>}
      {!data && !error && <div className="mt-8 h-32 animate-pulse rounded-2xl border border-white/[.06] bg-white/[.025]"/>}
      {data && <><div className="mt-7 grid gap-3 sm:grid-cols-2"><div className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><p className="text-[10px] uppercase tracking-[.15em] text-slate-500">Account</p><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent-bright">{data.user.name.split(/\s+/).slice(0,2).map((part)=>part[0]).join('').toUpperCase()}</div></div><h2 className="mt-3 text-lg font-semibold">{data.user.name}</h2><p className="mt-1 text-xs text-slate-500">{data.user.email}</p></div><div className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><p className="text-[10px] uppercase tracking-[.15em] text-slate-500">Minutez wallet</p><Wallet size={17} className="text-accent-bright"/></div><p className="mt-3 text-2xl font-bold">{data.wallet.currency} {Number(data.wallet.balance).toLocaleString()}</p><p className="mt-1 text-[10px] text-slate-500">Wallet credits and adjustments</p></div></div>
        <section className="mt-8"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Your orders</h2><span className="text-[10px] text-slate-600">Status refreshes automatically</span></div>{data.orders.length===0?<div className="glass rounded-2xl p-8 text-center"><p className="text-sm font-semibold">No orders yet</p><p className="mt-2 text-xs text-slate-500">Choose a plan and your payment requests will appear here.</p><Link href="/#plans" className="mt-4 inline-flex rounded-lg bg-accent px-4 py-2.5 text-[10px] font-bold text-white">Browse plans</Link></div>:<div className="space-y-3">{data.orders.map((order)=><article key={order.id} className="glass rounded-2xl p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[9px] uppercase tracking-[.16em] text-slate-500">{order.isp} · {order.months} {order.months===1?'month':'months'}</p><h3 className="mt-1 text-sm font-bold">{order.planName} <span className="font-normal text-slate-400">· {order.dataPackage}</span></h3><p className="mt-1 text-[9px] text-slate-600">Order {order.id.slice(0,8).toUpperCase()} · {new Date(order.createdAt).toLocaleString()}</p></div><span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold ${order.status==='approved'?'border-cyan-300/20 bg-cyan-300/[.07] text-cyan-200':order.status==='rejected'?'border-red-300/20 bg-red-300/[.07] text-red-200':'border-amber-300/20 bg-amber-300/[.07] text-amber-100'}`}>{order.status==='pending_review'?'Awaiting approval':order.status==='approved'?'Approved':'Action needed'}</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.06] pt-3"><p className="text-[10px] text-slate-500">Payment slip received · <span className="text-slate-300">LKR {Number(order.total).toLocaleString()}</span></p><p className="text-[10px] text-slate-400">{order.customerMessage}</p></div>{order.adminNote&&order.status==='rejected'&&<p className="mt-3 rounded-lg border border-red-300/15 bg-red-300/[.05] p-3 text-[10px] text-red-100/80">Admin note: {order.adminNote}</p>}{order.status==='approved'&&order.configUri&&<div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/[.045] p-3.5"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-semibold text-cyan-100">{order.orderType === 'gift-card' ? 'Your gift card code is ready' : 'Your V2Ray configuration is ready'}</p><p className="mt-1 text-[9px] text-cyan-100/55">{order.orderType === 'gift-card' ? 'Share this code with the recipient, or redeem it to your wallet.' : 'Keep this private. Import it into your V2Ray client.'}</p></div><button onClick={()=>void copyConfig(order)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-200/20 px-3 py-2 text-[9px] font-semibold text-cyan-100 hover:bg-cyan-100/[.06]">{copied===order.id?<Check size={12}/>:<Copy size={12}/>} {copied===order.id?'Copied':(order.orderType === 'gift-card' ? 'Copy code' : 'Copy link')}</button></div><textarea readOnly value={order.configUri} className="mt-3 h-16 w-full resize-none rounded-lg border border-cyan-100/10 bg-black/30 p-2.5 font-mono text-[9px] text-cyan-50/70 outline-none"/></div>}</article>)}</div>}</section>
        <section className="mt-8"><h2 className="mb-4 text-lg font-semibold">Wallet history</h2><div className="glass divide-y divide-white/[.06] rounded-2xl px-4">{data.transactions.length===0?<p className="py-5 text-xs text-slate-500">No wallet activity yet.</p>:data.transactions.map((tx)=><div key={tx.id} className="flex items-center justify-between gap-3 py-3 text-[10px]"><span className="min-w-0"><span className="block truncate text-slate-300">{tx.note}</span><span className="mt-1 block text-[9px] text-slate-600">{new Date(tx.createdAt).toLocaleString()}</span></span><span className={tx.kind==='credit'?'shrink-0 text-cyan-300':'shrink-0 text-red-300'}>{tx.kind==='credit'?'+':'−'} LKR {Number(tx.amount).toLocaleString()}</span></div>)}</div></section></>}
    </div>
  </main>;
}

export default function AccountPage() { return <Suspense fallback={<main className="min-h-screen bg-[var(--canvas)]"/>}><AccountContent/></Suspense>; }
