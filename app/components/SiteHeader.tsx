'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Search, ShoppingCart, X, Clock3, CircleCheck, AlertCircle } from 'lucide-react';
import AccountNav from './AccountNav';
import { usePreferences } from './PreferencesProvider';
import MinutezLogo from './MinutezLogo';

type OrderNotice = { id: string; planName: string; status: 'pending_review'|'approved'|'rejected'; customerMessage: string; adminNote: string; updatedAt: number };
const noticeTitle: Record<OrderNotice['status'], string> = { pending_review: 'Payment is being reviewed', approved: 'Your plan is ready', rejected: 'Payment needs attention' };
const noticeIcon = { pending_review: Clock3, approved: CircleCheck, rejected: AlertCircle };
function relativeTime(timestamp: number) { const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000)); if (!days) return 'Today'; if (days === 1) return 'Yesterday'; if (days < 30) return `${days} days ago`; const months = Math.floor(days / 30); return `${months} month${months === 1 ? '' : 's'} ago`; }

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<OrderNotice[]>([]);
  const [readKeys, setReadKeys] = useState<string[]>([]);
  const [activeNav, setActiveNav] = useState('Home');
  const noticeRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { currency, setCurrency, theme, setTheme } = usePreferences();
  const unread = orders.filter((order) => !readKeys.includes(`${order.id}:${order.updatedAt}`));
  const navItems = useMemo(() => [{ label: 'Home', href: '/#top' }, { label: 'V2Ray', href: '/#v2ray-plans' }, { label: 'Guides', href: '/#guides' }, { label: 'Contact', href: '/#support' }], []);

  useEffect(() => {
    const syncActiveNav = () => {
      if (pathname === '/v2ray') { setActiveNav('V2Ray'); return; }
      if (pathname === '/v2ray/guide') { setActiveNav('Guides'); return; }
      if (pathname !== '/') { setActiveNav(''); return; }
      const section = window.location.hash;
      setActiveNav(section === '#v2ray-plans' || section === '#plans' ? 'V2Ray' : section === '#guides' ? 'Guides' : section === '#support' ? 'Contact' : 'Home');
    };
    syncActiveNav();
    window.addEventListener('hashchange', syncActiveNav);
    window.addEventListener('popstate', syncActiveNav);
    return () => { window.removeEventListener('hashchange', syncActiveNav); window.removeEventListener('popstate', syncActiveNav); };
  }, [pathname]);

  useEffect(() => {
    fetch('/api/orders', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null).then((result) => { if (Array.isArray(result?.orders)) setOrders(result.orders); }).catch(() => undefined);
    try { setReadKeys(JSON.parse(localStorage.getItem('minutez-notices-read') || '[]')); } catch { setReadKeys([]); }
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;
    const close = (event: PointerEvent) => { if (!noticeRef.current?.contains(event.target as Node)) setNotificationsOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setNotificationsOpen(false); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [notificationsOpen]);

  const markAllRead = () => { const keys = orders.map((order) => `${order.id}:${order.updatedAt}`); setReadKeys(keys); try { localStorage.setItem('minutez-notices-read', JSON.stringify(keys)); } catch { /* Storage may be unavailable. */ } };
  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => { event.preventDefault(); if (query.trim()) window.location.href = `/?q=${encodeURIComponent(query.trim())}#v2ray-plans`; };
  const goHome = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== '/') return;
    event.preventDefault();
    setActiveNav('Home');
    if (window.location.hash) window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (pathname.startsWith('/admin')) return null;

  return <header className="fixed inset-x-0 top-3 z-30 px-3 sm:top-4 sm:px-5"><div className="mx-auto max-w-7xl"><div className="tech-nav flex h-16 flex-nowrap items-center justify-between gap-4 rounded-2xl px-4 sm:px-6">
    <Link href="/#top" onClick={goHome} className="flex shrink-0 items-center gap-2.5" aria-label="Minutez Store home"><MinutezLogo className="h-9 w-9 drop-shadow-[0_0_14px_rgba(0,229,255,.22)]"/><span className="hidden text-[14px] font-extrabold tracking-[-.04em] sm:block">Minutez <span className="text-cyan-300">Store</span></span></Link>
    <nav className="ml-8 hidden shrink-0 items-center gap-8 xl:flex">{navItems.map((item)=>{const active=activeNav===item.label;return <Link key={item.label} href={item.href} onClick={(event)=>item.label==='Home'?goHome(event):setActiveNav(item.label)} className={`relative whitespace-nowrap rounded-xl px-2.5 py-2 text-[10px] font-medium transition after:absolute after:bottom-1 after:left-2.5 after:right-2.5 after:h-0.5 after:rounded-full after:bg-[var(--accent)] after:transition-transform hover:bg-white/[.06] hover:text-white ${active?'bg-cyan-400/[.08] text-cyan-200 after:scale-x-100':'text-slate-400 after:scale-x-0'}`}>{item.label}</Link>;})}</nav>
    <div className="ml-auto flex shrink-0 flex-nowrap items-center gap-1.5 whitespace-nowrap sm:gap-2">
      {searchOpen&&<form onSubmit={submitSearch} className="absolute left-3 right-3 top-[calc(100%+9px)] flex rounded-xl border border-white/10 bg-[var(--surface-95)] p-2 shadow-2xl backdrop-blur-xl sm:left-auto sm:right-[310px] sm:w-64"><input autoFocus value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search plans…" className="min-w-0 flex-1 bg-transparent px-2 text-xs text-white outline-none placeholder:text-slate-500"/><button className="rounded-lg bg-cyan-500 px-3 py-2 text-[10px] font-bold text-white">Search</button></form>}
      <button type="button" onClick={()=>setSearchOpen((value)=>!value)} aria-label={searchOpen?'Close search':'Search plans'} className="hidden rounded-xl p-2 text-slate-400 transition hover:bg-white/[.06] hover:text-white sm:inline-flex">{searchOpen?<X size={16}/>:<Search size={16}/>}</button>
      <div role="group" aria-label="Display currency. USD prices are approximate; checkout is charged in LKR." title="USD prices are approximate; checkout is charged in LKR." className="preference-segment hidden whitespace-nowrap sm:flex"><span className={`preference-thumb ${currency==='USD'?'is-right':''}`}/>{(['LKR','USD'] as const).map((option)=><button key={option} type="button" onClick={()=>setCurrency(option)} aria-pressed={currency===option} className={`preference-option whitespace-nowrap ${currency===option?'is-active':''}`}>{option}</button>)}</div>
      <button type="button" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={`Switch to ${theme==='dark'?'light':'dark'} mode`} aria-pressed={theme==='light'} className="theme-switch hidden whitespace-nowrap md:inline-flex"><span className={`theme-switch-thumb ${theme==='dark'?'is-right':''}`}/><span className={`theme-switch-label whitespace-nowrap ${theme==='light'?'is-active':''}`}>LIGHT</span><span className={`theme-switch-label whitespace-nowrap ${theme==='dark'?'is-active':''}`}>DARK</span></button>
      <Link href="/account" aria-label="Open your orders" className="relative shrink-0 whitespace-nowrap rounded-xl p-2 text-slate-400 transition hover:bg-white/[.06] hover:text-white"><ShoppingCart size={16}/></Link>
      <div className="hidden shrink-0 whitespace-nowrap sm:block"><AccountNav/></div>
      <div ref={noticeRef} className="relative"><button type="button" onClick={()=>setNotificationsOpen((value)=>!value)} aria-label={`Notifications${unread.length?`, ${unread.length} unread`:''}`} aria-expanded={notificationsOpen} className="relative rounded-xl p-2 text-slate-400 transition hover:bg-white/[.06] hover:text-white"><Bell size={16}/>{unread.length>0&&<span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[8px] font-bold text-white">{unread.length>9?'9+':unread.length}</span>}</button>
        {notificationsOpen&&<div className="absolute right-0 top-[calc(100%+12px)] z-[70] w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-white/10 bg-[var(--surface-95)] shadow-2xl backdrop-blur-2xl"><div className="flex items-center justify-between border-b border-white/[.07] px-4 py-4"><div><h2 className="text-sm font-semibold text-white">Notifications</h2><p className="mt-1 text-[10px] text-slate-500">Order updates from Minutez Store</p></div><span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-1 text-[9px] font-semibold text-cyan-200">{unread.length} unread</span></div>
          <div className="max-h-[330px] overflow-y-auto">{orders.length?orders.slice(0,8).map((order)=>{const isUnread=!readKeys.includes(`${order.id}:${order.updatedAt}`);const Icon=noticeIcon[order.status];return <Link href="/account" key={order.id} onClick={()=>setNotificationsOpen(false)} className="flex gap-3 border-b border-white/[.045] px-4 py-3.5 transition hover:bg-white/[.035]"><span className="relative mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-400/[.09] text-cyan-300">{isUnread&&<span className="absolute -left-1 top-1 h-2 w-2 rounded-full bg-cyan-400"/>}<Icon size={15}/></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><b className="truncate text-[11px] font-semibold text-slate-100">{noticeTitle[order.status]}</b><time className="shrink-0 text-[9px] text-slate-600">{relativeTime(order.updatedAt)}</time></span><span className="mt-1 block text-[10px] text-slate-400">{order.planName} · {order.status==='approved'?'Your configuration is available in your account.':order.status==='rejected'?(order.adminNote||'Please review the note on your account.'):order.customerMessage}</span></span></Link>; }):<div className="px-5 py-8 text-center"><span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/[.07] bg-white/[.025] text-slate-500"><Bell size={17}/></span><p className="mt-3 text-xs font-medium text-slate-300">You’re all caught up</p><p className="mt-1 text-[10px] text-slate-500">Order updates will show up here.</p></div>}</div>
          <div className="grid grid-cols-2 gap-2 border-t border-white/[.07] p-3"><button type="button" disabled={!unread.length} onClick={markAllRead} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[.08] px-2 py-2.5 text-[9px] font-medium text-slate-300 hover:bg-white/[.04] disabled:opacity-40"><Check size={12}/>Mark all read</button><Link href="/account" onClick={()=>setNotificationsOpen(false)} className="inline-flex items-center justify-center rounded-xl bg-cyan-500/90 px-2 py-2.5 text-[9px] font-semibold text-white hover:bg-cyan-400">View all notifications</Link></div></div>}
      </div>
      <button type="button" aria-label="Toggle navigation" onClick={()=>setMobileOpen((value)=>!value)} className="rounded-xl border border-white/[.1] p-2 text-slate-300 xl:hidden"><span className="block h-px w-4 bg-current"/><span className="mt-1 block h-px w-4 bg-current"/></button>
    </div></div>{mobileOpen&&<nav className="tech-nav mt-2 flex flex-col gap-1 rounded-2xl p-2 xl:hidden">{navItems.map((item)=>{const active=activeNav===item.label;return <Link key={item.label} href={item.href} onClick={(event)=>{setMobileOpen(false);if(item.label==='Home')goHome(event);else setActiveNav(item.label);}} className={`rounded-xl px-3 py-2.5 text-xs transition hover:bg-white/[.05] ${active?'text-cyan-300 underline decoration-[var(--accent)] decoration-2 underline-offset-4':'text-slate-300'}`}>{item.label}</Link>;})}<div className="flex items-center justify-between gap-3 border-t border-white/[.07] p-2"><div role="group" aria-label="Display currency" className="preference-segment"><span className={`preference-thumb ${currency==='USD'?'is-right':''}`}/>{(['LKR','USD'] as const).map((option)=><button key={option} type="button" onClick={()=>setCurrency(option)} aria-pressed={currency===option} className={`preference-option ${currency===option?'is-active':''}`}>{option}</button>)}</div><button type="button" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={`Switch to ${theme==='dark'?'light':'dark'} mode`} aria-pressed={theme==='light'} className="theme-switch"><span className={`theme-switch-thumb ${theme==='dark'?'is-right':''}`}/><span className={`theme-switch-label ${theme==='light'?'is-active':''}`}>LIGHT</span><span className={`theme-switch-label ${theme==='dark'?'is-active':''}`}>DARK</span></button></div><div className="border-t border-white/[.07] p-2"><AccountNav compact/></div></nav>}</div></header>;
}
