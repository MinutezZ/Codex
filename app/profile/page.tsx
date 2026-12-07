'use client';

import Link from 'next/link';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Camera, Check, ChevronRight, CircleHelp, Clock3, CreditCard, Gift, History, Pencil, ShieldCheck, Sparkles, Wallet, Wifi } from 'lucide-react';

type Transaction = { id: string; kind: string; amount: number; balanceAfter: number; note: string; createdAt: number };
type Profile = { id: string; name: string; email: string; role: string; avatarData: string; createdAt: number };
type AccountData = { user: { id: string; name: string; email: string; role: string }; wallet: { balance: number; currency: string }; transactions: Transaction[]; orders: { id: string; status: string }[] };
const money = (value: number) => `Rs. ${Number(value || 0).toLocaleString('en-LK')}`;
const tiers = [{ name: 'Bronze', at: 0 }, { name: 'Silver', at: 5 }, { name: 'Gold', at: 15 }, { name: 'Platinum', at: 30 }, { name: 'Diamond', at: 60 }];

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [account, setAccount] = useState<AccountData | null>(null);
  const [name, setName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([fetch('/api/profile', { cache: 'no-store' }), fetch('/api/orders', { cache: 'no-store' })]).then(async ([profileResponse, accountResponse]) => {
      if (profileResponse.status === 401 || accountResponse.status === 401) { window.location.replace('/login?next=%2Fprofile'); return; }
      const p = await profileResponse.json(); const a = await accountResponse.json();
      if (!profileResponse.ok || !accountResponse.ok) throw new Error(p.error || a.error || 'Could not load your profile.');
      setProfile(p.user); setName(p.user.name); setAccount(a);
    }).catch((e) => setError(e instanceof Error ? e.message : 'Could not load your profile.'));
  }, []);

  const rankData = useMemo(() => {
    const completed = account?.orders.filter((order) => order.status === 'approved').length || 0;
    let index = tiers.findIndex((tier, i) => i < tiers.length - 1 && completed >= tier.at && completed < tiers[i + 1].at);
    if (completed >= tiers[tiers.length - 1].at) index = tiers.length - 1;
    if (index < 0) index = 0;
    const start = tiers[index].at; const end = tiers[Math.min(index + 1, tiers.length - 1)].at;
    const progress = index === tiers.length - 1 ? 100 : Math.min(100, ((completed - start) / (end - start)) * 100);
    return { completed, index, progress, current: tiers[index], next: tiers[Math.min(index + 1, tiers.length - 1)] };
  }, [account]);
  const creditsAdded = account?.transactions.filter((item) => item.kind === 'credit').reduce((sum, item) => sum + Number(item.amount), 0) || 0;
  const creditsSpent = account?.transactions.filter((item) => item.kind === 'debit').reduce((sum, item) => sum + Number(item.amount), 0) || 0;
  const initials = (profile?.name || 'M').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const saveProfile = async (avatarData = profile?.avatarData || '') => {
    if (!name.trim()) return setError('Please enter your name.');
    setSaving(true); setError('');
    try {
      const response = await fetch('/api/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, avatarData }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save your profile.');
      setProfile(result.user); setName(result.user.name); setEditingName(false); window.dispatchEvent(new CustomEvent('minutez-profile-updated', { detail: result.user })); setNotice('Profile updated'); window.setTimeout(() => setNotice(''), 2200);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your profile.'); }
    finally { setSaving(false); }
  };
  const uploadAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 300 * 1024) { setError('Choose a PNG, JPG or WEBP image under 300 KB.'); event.target.value = ''; return; }
    const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') void saveProfile(reader.result); }; reader.readAsDataURL(file);
  };
  const since = profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'September 2026';

  return <main className="profile-page min-h-screen bg-[var(--canvas)] pb-16 pt-24 text-[var(--text-primary)] sm:pt-24">
    <div className="profile-atmosphere" aria-hidden="true"/>
    <div className="shell relative z-10 max-w-6xl">
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">{error}</div>}
      {notice && <div role="status" className="fixed right-5 top-24 z-[80] flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-[var(--surface)] px-4 py-3 text-xs text-cyan-300 shadow-xl"><Check size={14}/>{notice}</div>}
      {!profile || !account ? <div className="profile-glass h-64 animate-pulse rounded-3xl"/> : <>
        <section className="profile-glass profile-enter overflow-hidden rounded-[28px]">
          <div className="profile-banner relative h-36 sm:h-44"><div className="absolute inset-0 opacity-60" style={{backgroundImage:'linear-gradient(90deg, rgb(9 10 15 / .15), transparent 70%), radial-gradient(circle at 80% 20%, rgb(0 229 255 / .17), transparent 30%)'}}/><div className="absolute bottom-4 right-5 flex items-center gap-2 rounded-full border border-white/10 bg-black/25 px-3 py-1.5 text-[9px] font-semibold tracking-[.15em] text-cyan-100/80 backdrop-blur"><Sparkles size={12}/> MEMBER SPACE</div></div>
          <div className="relative flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-end sm:px-8">
            <div className="relative -mt-12 h-24 w-24 shrink-0 sm:-mt-14 sm:h-28 sm:w-28"><div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-[var(--surface)] bg-gradient-to-br from-cyan-400/30 via-sky-500/15 to-sky-600/30 text-2xl font-bold text-cyan-100 shadow-[0_0_35px_rgba(0,229,255,.18)]">{profile.avatarData?<img src={profile.avatarData} alt="Profile" className="h-full w-full object-cover"/>:initials}</div><button type="button" onClick={()=>uploadRef.current?.click()} aria-label="Change profile picture" className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--stroke)] bg-[var(--surface)] text-cyan-300 shadow-lg transition hover:scale-105"><Camera size={14}/></button><input ref={uploadRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={uploadAvatar}/></div>
            <div className="min-w-0 flex-1 pb-1"><div className="flex flex-wrap items-center gap-2.5">{editingName?<><input autoFocus value={name} onChange={(e)=>setName(e.target.value)} onKeyDown={(e)=>{if(e.key==='Enter')void saveProfile();if(e.key==='Escape')setEditingName(false)}} className="max-w-full rounded-lg border border-[var(--stroke)] bg-[var(--canvas)] px-2 py-1 text-xl font-bold outline-none focus:border-cyan-400"/><button onClick={()=>void saveProfile()} disabled={saving} className="rounded-lg bg-cyan-400 px-3 py-2 text-[10px] font-bold text-[#090A0F]">{saving?'Saving…':'Save'}</button><button onClick={()=>{setName(profile.name);setEditingName(false)}} className="text-xs text-[var(--text-muted)]">Cancel</button></>:<><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{profile.name}</h1><button type="button" onClick={()=>setEditingName(true)} aria-label="Edit name" className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/5 hover:text-cyan-300"><Pencil size={14}/></button></>}<span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/20 bg-amber-400/[.08] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.1em] text-amber-300"><span>🏅</span> {rankData.current.name}</span></div><div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[var(--text-muted)]"><span className="inline-flex items-center gap-1.5"><Clock3 size={12}/>Member since {since}</span><span className="inline-flex items-center gap-1.5 break-all"><span>✉</span>{profile.email}</span></div></div>
          </div>
        </section>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
          <div className="profile-enter" style={{animationDelay:'80ms'}}>
            <div className="wallet-scene"><div className="wallet-flipper">
              <article className="wallet-face wallet-front"><div className="flex items-start justify-between"><div><p className="wallet-brand text-[9px] font-bold tracking-[.22em]">MINUTEZ STORE</p><p className="wallet-muted mt-1 text-[8px] tracking-[.18em]">STORE CREDIT</p></div><span className="wallet-chip"><span/><span/><span/><span/></span></div><div className="mt-auto"><p className="wallet-muted text-[9px] tracking-[.16em]">AVAILABLE BALANCE</p><p className="mt-1 text-3xl font-bold tracking-tight">{money(account.wallet.balance)}</p><div className="mt-5 flex items-end justify-between"><div><p className="wallet-muted text-[8px] uppercase tracking-[.15em]">Cardholder</p><p className="mt-1 text-xs font-semibold">{profile.name.split(' ')[0]}</p></div><div className="text-right"><p className="wallet-muted text-[8px] uppercase tracking-[.15em]">Member since</p><p className="mt-1 text-[10px] font-medium">{new Date(profile.createdAt).toLocaleDateString('en-US',{month:'short',year:'numeric'})}</p></div><Wifi size={20} className="rotate-90 text-cyan-500"/></div></div></article>
              <article className="wallet-face wallet-back"><div className="wallet-stripe"/><div className="mt-6 space-y-2.5"><div className="flex justify-between text-[11px]"><span className="wallet-muted">Added</span><span className="wallet-credit font-semibold">{money(creditsAdded)}</span></div><div className="flex justify-between text-[11px]"><span className="wallet-muted">Spent</span><span className="wallet-value font-semibold">{money(creditsSpent)}</span></div><div className="wallet-divider my-3 border-t"/><div className="flex items-center justify-between"><span className="wallet-muted text-[9px] font-bold tracking-[.17em]">AVAILABLE</span><span className="text-lg font-bold">{money(account.wallet.balance)}</span></div></div><p className="wallet-hint absolute bottom-5 left-6 text-[8px] tracking-[.14em]">TAP OR HOVER TO FLIP</p></article>
            </div></div>
            <section className="profile-glass mt-5 rounded-2xl p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">MEMBER RANK</p><h2 className="mt-1 text-lg font-bold">{rankData.current.name} <span className="text-sm font-medium text-[var(--text-muted)]">→ {rankData.next.name}</span></h2></div><span className="rounded-full border border-cyan-300/20 bg-cyan-300/[.08] px-3 py-1.5 text-[9px] font-semibold text-cyan-200">{rankData.completed} approved purchase{rankData.completed===1?'':'s'}</span></div><div className="relative mt-6"><div className="h-2 overflow-hidden rounded-full bg-[var(--stroke)]"><div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-600 shadow-[0_0_16px_rgba(0,229,255,.4)] transition-all duration-700" style={{width:`${rankData.progress}%`}}/></div><span className="absolute -top-1.5 h-5 w-5 rounded-full border-4 border-[var(--surface)] bg-cyan-300 shadow-[0_0_18px_rgba(0,229,255,.7)] transition-all" style={{left:`calc(${rankData.progress}% - 10px)`}}/></div><div className="mt-4 flex justify-between">{tiers.map((tier,i)=><div key={tier.name} className={`text-center ${i<=rankData.index?'text-cyan-300':'text-[var(--text-muted)]'}`}><span className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border text-[9px] font-bold ${i<=rankData.index?'border-cyan-300/30 bg-cyan-300/10':'border-[var(--stroke)] bg-[var(--canvas)]'}`}>{i+1}</span><span className="mt-1 block text-[8px] font-semibold sm:text-[9px]">{tier.name}</span></div>)}</div><p className="mt-4 text-[10px] text-[var(--text-muted)]">{rankData.index===tiers.length-1?'You’ve reached the highest member tier.':`${Math.max(0,rankData.next.at-rankData.completed)} more approved purchase${rankData.next.at-rankData.completed===1?'':'s'} to reach ${rankData.next.name}.`}</p></section>
          </div>

          <aside className="profile-glass profile-enter flex flex-col gap-2.5 rounded-2xl p-4 sm:p-5" style={{animationDelay:'150ms'}}><div className="mb-1"><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">QUICK ACTIONS</p><h2 className="mt-1 text-lg font-bold">Your wallet</h2></div><Link href="/gift-cards?mode=credit" className="flex items-center justify-between rounded-xl bg-gradient-to-r from-cyan-400 to-sky-600 px-4 py-3.5 text-xs font-bold text-[#061018] shadow-[0_8px_30px_rgba(0,229,255,.16)] transition hover:brightness-110"><span className="flex items-center gap-2"><Wallet size={15}/>Top up credit</span><ArrowUpRight size={14}/></Link><Link href="/gift-cards?redeem=1" className="profile-action"><Gift size={14}/>Redeem gift card<ChevronRight size={13} className="ml-auto text-[var(--text-muted)]"/></Link><Link href="/gift-cards" className="profile-action"><Gift size={14}/>Buy gift card<ChevronRight size={13} className="ml-auto text-[var(--text-muted)]"/></Link><a href="#wallet-history" className="profile-action"><History size={14}/>Credit history<ChevronRight size={13} className="ml-auto text-[var(--text-muted)]"/></a><div className="my-1 border-t border-[var(--stroke)]"/><Link href="/account" className="profile-action"><CreditCard size={14}/>View Purchase History<ChevronRight size={13} className="ml-auto text-[var(--text-muted)]"/></Link><div className="mt-auto rounded-xl border border-[var(--stroke)] bg-[var(--canvas)]/50 p-3"><p className="flex items-center gap-2 text-[10px] font-semibold"><ShieldCheck size={13} className="text-cyan-300"/>Account protected</p><p className="mt-1.5 text-[9px] leading-4 text-[var(--text-muted)]">Your account details and wallet are visible only to you.</p></div></aside>
        </div>

        <section id="wallet-history" className="profile-glass profile-enter mt-5 rounded-2xl p-5 sm:p-6" style={{animationDelay:'220ms'}}><div className="mb-4 flex items-center justify-between"><div><p className="text-[9px] font-bold tracking-[.2em] text-cyan-300">WALLET ACTIVITY</p><h2 className="mt-1 text-lg font-bold">Credit history</h2></div><Link href="/account" className="text-[10px] font-semibold text-cyan-300 hover:text-cyan-200">All account activity →</Link></div>{account.transactions.length===0?<div className="rounded-xl border border-dashed border-[var(--stroke)] px-4 py-7 text-center"><CircleHelp size={19} className="mx-auto text-[var(--text-muted)]"/><p className="mt-2 text-xs font-medium">No wallet activity yet</p><p className="mt-1 text-[10px] text-[var(--text-muted)]">Your top ups and credit purchases will show here.</p></div>:<div className="divide-y divide-[var(--stroke)]">{account.transactions.slice(0,6).map((tx)=><div key={tx.id} className="flex items-center gap-3 py-3"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tx.kind==='credit'?'bg-cyan-400/10 text-cyan-300':'bg-white/5 text-[var(--text-muted)]'}`}>{tx.kind==='credit'?<ArrowDownLeft size={15}/>:<ArrowUpRight size={15}/>}</span><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-medium">{tx.note}</p><p className="mt-1 text-[9px] text-[var(--text-muted)]">{new Date(tx.createdAt).toLocaleDateString()}</p></div><span className={`text-xs font-bold ${tx.kind==='credit'?'text-cyan-300':'text-[var(--text-primary)]'}`}>{tx.kind==='credit'?'+':'−'}{money(tx.amount)}</span></div>)}</div>}</section>
      </>}
    </div>
  </main>;
}
