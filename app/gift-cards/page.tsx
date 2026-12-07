'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Check, ChevronRight, CreditCard, Gift, Heart, LoaderCircle, ShieldCheck, Wallet, X } from 'lucide-react';
import SiteFooter from '../components/SiteFooter';

const amounts = [500, 1000, 2000, 3000, 5000, 10000];
const steps = [{ n: '01', title: 'Choose Amount', text: 'Pick a preset or enter a custom value.' }, { n: '02', title: 'Complete Payment', text: 'Upload your payment slip for review.' }, { n: '03', title: 'Share the Code', text: 'We issue the gift code after approval.' }];
const lkr = (amount: number) => `Rs. ${amount.toLocaleString('en-LK')}`;

export default function GiftCardsPage() {
  const [mode, setMode] = useState<'gift-card' | 'store-credit'>('gift-card');
  const [amount, setAmount] = useState(500);
  const [custom, setCustom] = useState('');
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.get('mode') === 'credit') setMode('store-credit');
    if (query.get('redeem') === '1') setRedeemOpen(true);
  }, []);
  const amountValue = custom ? Number(custom) : amount;
  const valid = Number.isInteger(amountValue) && amountValue >= 100 && amountValue <= 50000;
  const buyHref = `/checkout?type=gift&mode=${mode === 'gift-card' ? 'gift' : 'credit'}&amount=${encodeURIComponent(String(amountValue))}`;

  const redeem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(''); setSuccess(''); setRedeeming(true);
    try {
      const response = await fetch('/api/gift-cards/redeem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
      const result = await response.json();
      if (!response.ok) throw new Error(response.status === 401 ? 'Sign in to redeem this code.' : result.error || 'Could not redeem this code.');
      setSuccess(`${lkr(result.amount)} added to your store wallet.`); setCode('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not redeem this code.'); }
    finally { setRedeeming(false); }
  };

  return <main className="gift-page flex min-h-screen flex-col pt-28 text-[var(--text-primary)] sm:pt-32">
    <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 sm:px-6">
      <div className="mx-auto max-w-3xl text-center"><span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[.07] px-3.5 py-2 text-[10px] font-semibold tracking-[.12em] text-cyan-200"><Gift size={13}/> Digital Gift Cards</span><h1 className="mt-6 text-4xl font-semibold tracking-[-.05em] sm:text-6xl">Give the Gift of <span className="neon-sweep">Choice</span></h1><p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[var(--text-muted)] sm:text-base">Purchase a gift card and share the code with anyone. They can redeem it for store credit and use it on any product.</p></div>

      <div className="gift-panel mx-auto mt-8 grid w-full max-w-5xl gap-3 rounded-2xl p-4 sm:grid-cols-2 sm:p-5">{([{ key: 'gift-card', title: 'Buy as Gift Card', subtitle: 'Get a code to share with someone', icon: Gift }, { key: 'store-credit', title: 'Buy Store Credit', subtitle: 'Add credit to your own account', icon: Wallet }] as const).map(({key,title,subtitle,icon:Icon})=><button type="button" key={key} onClick={()=>setMode(key)} aria-pressed={mode===key} className={`gift-mode-card ${mode===key?'is-selected':''}`}><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><Icon size={19}/></span><span className="min-w-0 flex-1 text-left"><b className="block text-sm">{title}</b><span className="mt-1 block text-[10px] text-[var(--text-muted)]">{subtitle}</span></span>{mode===key&&<span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#00E5FF] text-[#090A0F]"><Check size={12}/></span>}</button>)}</div>

      <section className="gift-panel mx-auto mt-8 w-full max-w-5xl rounded-2xl p-5 sm:p-7"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">CHOOSE AN AMOUNT</p><h2 className="mt-1 text-xl font-semibold">How much would you like?</h2></div><span className="rounded-full border border-[var(--stroke)] bg-[var(--canvas)]/60 px-3 py-1.5 text-[9px] text-[var(--text-muted)]">Rs. 100 – Rs. 50,000</span></div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{amounts.map((value)=><button type="button" key={value} onClick={()=>{setAmount(value);setCustom('');}} className={`gift-amount ${!custom&&amount===value?'is-selected':''}`}><span>{lkr(value)}</span>{!custom&&amount===value&&<Check size={14} className="text-[#00E5FF]"/>}</button>)}</div>
        <label className="mt-3 block"><span className="sr-only">Custom amount in rupees</span><div className={`flex items-center rounded-xl border bg-[var(--canvas)]/50 px-4 transition focus-within:border-cyan-400/50 ${custom&&(!valid)?'border-rose-400/50':'border-[var(--stroke)]'}`}><span className="text-xs text-[var(--text-muted)]">Rs.</span><input inputMode="numeric" type="number" min="100" max="50000" value={custom} onChange={(e)=>setCustom(e.target.value)} placeholder="Custom amount" className="min-w-0 flex-1 bg-transparent px-2 py-3.5 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/60"/><span className="text-[9px] text-[var(--text-muted)]">LKR</span></div></label>{custom&&(!valid)&&<p className="mt-2 text-[10px] text-rose-300">Enter a whole amount between Rs. 100 and Rs. 50,000.</p>}
      </section>

      <section className="gift-panel mx-auto mt-8 w-full max-w-5xl rounded-2xl p-5 sm:p-7"><div className="mb-5 flex items-center justify-between"><div><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">SIMPLE AND SECURE</p><h2 className="mt-1 text-lg font-semibold">How it works</h2></div><Heart size={16} className="text-cyan-300"/></div><div className="grid gap-4 sm:grid-cols-3">{steps.map((step)=><article key={step.n} className="gift-step"><span>{step.n}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div></section>
    </section>

    <div className="gift-sticky fixed inset-x-0 bottom-0 z-40 rounded-none border-x-0 border-b-0 border-t border-[var(--stroke)] px-3 py-3 backdrop-blur-2xl sm:px-6"><div className="mx-auto flex max-w-[620px] items-center gap-2.5 sm:gap-4"><div className="mr-auto min-w-0"><p className="text-[8px] font-semibold uppercase tracking-[.17em] text-[var(--text-muted)]">Selected Amount</p><p className="mt-0.5 truncate text-base font-bold sm:text-xl">{valid?lkr(amountValue):'Choose amount'}</p></div><button type="button" onClick={()=>{setRedeemOpen(true);setError('');setSuccess('');}} className="hidden items-center gap-2 rounded-xl border border-[var(--stroke)] bg-[var(--surface)] px-4 py-3 text-[10px] font-semibold transition hover:border-cyan-400/40 sm:inline-flex"><Gift size={14}/>Redeem a Code</button><button type="button" onClick={()=>{setRedeemOpen(true);setError('');setSuccess('');}} aria-label="Redeem a gift code" className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--stroke)] bg-[var(--surface)] text-[var(--text-muted)] sm:hidden"><Gift size={15}/></button><Link aria-disabled={!valid} onClick={(event)=>{if(!valid)event.preventDefault();}} href={buyHref} className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-[10px] font-bold text-[#090A0F] shadow-[0_6px_25px_rgba(0,229,255,.16)] transition hover:-translate-y-0.5 sm:px-6 sm:text-xs ${valid?'bg-gradient-to-r from-cyan-400 to-sky-600':'pointer-events-none bg-slate-500/40 text-slate-400'}`}>{mode==='gift-card'?'Buy Gift Card':'Buy Store Credit'} <ArrowRight size={14}/></Link></div></div>
    <SiteFooter/>

    {redeemOpen&&<div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(e)=>{if(e.target===e.currentTarget)setRedeemOpen(false);}}><section role="dialog" aria-modal="true" aria-labelledby="redeem-title" className="gift-panel w-full max-w-md rounded-2xl p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">GIFT CARD</p><h2 id="redeem-title" className="mt-1 text-xl font-bold">Redeem a Code</h2><p className="mt-1 text-[10px] text-[var(--text-muted)]">Redeemed value is added to your store wallet.</p></div><button type="button" onClick={()=>setRedeemOpen(false)} aria-label="Close" className="rounded-lg p-2 text-[var(--text-muted)] hover:bg-white/5"><X size={16}/></button></div><form onSubmit={redeem} className="mt-5"><label htmlFor="gift-code" className="mb-2 block text-[9px] font-semibold uppercase tracking-[.14em] text-[var(--text-muted)]">Gift code</label><input id="gift-code" value={code} onChange={(e)=>setCode(e.target.value)} placeholder="MZ-XXXXXXXXXX" className="w-full rounded-xl border border-[var(--stroke)] bg-[var(--canvas)] px-3.5 py-3 text-sm font-mono uppercase tracking-wider outline-none focus:border-cyan-400/50"/>{error&&<p role="alert" className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/[.07] p-3 text-[10px] text-rose-300">{error}</p>}{success&&<p role="status" className="mt-3 rounded-lg border border-cyan-400/20 bg-cyan-400/[.06] p-3 text-[10px] text-cyan-200">{success}</p>}<button disabled={redeeming||!code.trim()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-3 text-xs font-bold text-[#090A0F] disabled:opacity-50">{redeeming?<LoaderCircle size={14} className="animate-spin"/>:<ShieldCheck size={14}/>}Redeem Code</button></form><Link href="/profile" className="mt-4 flex items-center justify-center gap-1 text-[10px] text-[var(--text-muted)] hover:text-cyan-300">View your wallet <ChevronRight size={12}/></Link></section></div>}
  </main>;
}
