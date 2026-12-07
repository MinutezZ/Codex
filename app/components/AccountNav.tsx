'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogIn, LogOut } from 'lucide-react';

type User = { name: string; email: string; role?: string; avatarData?: string };

export default function AccountNav({ compact = false }: { compact?: boolean }) {
  const [user, setUser] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const loadUser = () => Promise.all([fetch('/api/auth/session', { cache: 'no-store' }).then((response) => response.json()), fetch('/api/profile', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null).catch(() => null)])
      .then(([result, profile]) => { if (active) setUser(result.user ? { ...result.user, avatarData: profile?.user?.avatarData || '' } : null); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setChecked(true); });
    const refresh = (event: Event) => {
      const updated = (event as CustomEvent<User>).detail;
      if (updated) setUser((current) => current ? { ...current, ...updated } : current);
      else void loadUser();
    };
    void loadUser();
    window.addEventListener('minutez-profile-updated', refresh);
    return () => { active = false; window.removeEventListener('minutez-profile-updated', refresh); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const logout = async () => {
    setLoggingOut(true);
    try { await fetch('/api/auth/logout', { method: 'DELETE' }); }
    finally { window.location.assign('/'); }
  };

  if (!checked) return <span className="inline-block h-9 w-[84px] animate-pulse rounded-xl border border-white/[.08] bg-white/[.03]" aria-label="Checking account"/>;

  if (!user) return <Link href="/login?next=%2F" className={`inline-flex whitespace-nowrap items-center justify-center gap-2 rounded-xl border border-white/[.12] bg-black/25 px-3.5 py-2.5 text-[11px] font-semibold text-white shadow-[0_4px_18px_rgba(0,0,0,.2)] transition hover:border-white/25 hover:bg-white/[.07] ${compact ? 'w-full' : ''}`}><LogIn size={14} strokeWidth={2}/><span>Login</span></Link>;

  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <div ref={menuRef} className={`relative ${compact ? 'w-full' : ''}`}>
    <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)} className={`flex whitespace-nowrap items-center gap-2 rounded-xl border border-white/[.12] bg-black/25 px-2.5 py-1.5 text-left transition hover:border-white/25 hover:bg-white/[.06] ${compact ? 'w-full' : ''}`}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent/30 bg-gradient-to-br from-cyan-400/25 to-[var(--surface)]/30 text-[10px] font-bold text-accent-soft shadow-[0_0_14px_rgba(0,229,255,.12)]" aria-hidden="true">{user.avatarData ? <img src={user.avatarData} alt="" className="h-full w-full object-cover"/> : initials || 'M'}</span>
      <span className="max-w-[120px] truncate text-[11px] font-semibold text-white">{user.name}</span>
      <ChevronDown size={13} className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}/>
    </button>
    {open && <div role="menu" className="absolute right-0 top-[calc(100%+10px)] z-[90] w-60 overflow-hidden rounded-2xl border border-white/[.11] bg-[var(--surface-95)] p-2 shadow-[0_18px_55px_rgba(0,0,0,.65)] backdrop-blur-2xl">
      <div className="flex items-center gap-3 border-b border-white/[.07] px-2.5 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent/30 bg-gradient-to-br from-cyan-400/25 to-[var(--surface)]/30 text-xs font-bold text-accent-soft" aria-hidden="true">{user.avatarData ? <img src={user.avatarData} alt="" className="h-full w-full object-cover"/> : initials || 'M'}</span>
        <span className="min-w-0"><span className="block truncate text-xs font-semibold text-white">{user.name}</span><span className="mt-1 block truncate text-[10px] text-slate-500">{user.email}</span></span>
      </div>
      {user.role === 'admin' && <Link role="menuitem" href="/admin" onClick={() => setOpen(false)} className="mt-2 block rounded-xl px-3 py-2.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/[.06] hover:text-white">Admin dashboard</Link>}
      <Link role="menuitem" href="/profile" onClick={() => setOpen(false)} className="mt-1 block rounded-xl px-3 py-2.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/[.06] hover:text-white">My profile</Link>
      <button type="button" role="menuitem" onClick={logout} disabled={loggingOut} className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[11px] font-medium text-slate-300 transition hover:bg-red-500/[.09] hover:text-red-200 disabled:opacity-50"><LogOut size={14}/>{loggingOut ? 'Signing out…' : 'Log out'}</button>
    </div>}
  </div>;
}
