'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Eye, EyeOff, Headphones, LockKeyhole, Signal, Zap } from 'lucide-react';

type Mode = 'signin' | 'signup';

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('signin');
  const [nextPath, setNextPath] = useState('/');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const requestedNext = new URLSearchParams(window.location.search).get('next');
    if (requestedNext?.startsWith('/') && !requestedNext.startsWith('//')) setNextPath(requestedNext);
    fetch('/api/auth/session', { cache: 'no-store' }).then(async (response) => {
      const result = await response.json();
      if (result.user) window.location.replace(requestedNext?.startsWith('/') && !requestedNext.startsWith('//') ? requestedNext : '/');
    }).catch(() => setError('Could not check your session. Please try again.'));
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    const values = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: values.get('name'), email: values.get('email'), password: values.get('password') }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not sign in. Please try again.');
      window.location.assign(nextPath);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return <main className="auth-page min-h-screen overflow-hidden bg-[var(--canvas)] text-white">
    <div className="auth-atmosphere" aria-hidden="true" />
    <section className="shell relative z-10 grid min-h-[calc(100vh-7rem)] items-center gap-12 pb-12 pt-28 sm:pt-32 md:grid-cols-[1fr_390px] lg:gap-20">
      <div className="mx-auto max-w-[520px] md:mx-0"><h1 className="max-w-[520px] text-[34px] font-extrabold leading-[1.05] tracking-[-.055em] sm:text-[40px]">Sri Lanka’s trusted digital marketplace.</h1><p className="mt-3 max-w-[460px] text-[13px] leading-6 text-slate-400">Sign in to track your orders, manage your V2Ray plans and continue to checkout.</p><ul className="mt-6 space-y-2.5 text-[13px] text-slate-200">{[{icon:Check,text:'Clear plans and fair prices'},{icon:Zap,text:'Fast digital delivery'},{icon:LockKeyhole,text:'Secure checkout flow'},{icon:Headphones,text:'Local customer support'}].map(({icon:Icon,text})=><li key={text} className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/15 bg-accent/[.06] text-cyan-300"><Icon size={14}/></span>{text}</li>)}</ul></div>

    <section className="glass relative mx-auto w-full max-w-[390px] rounded-2xl p-5 shadow-[0_28px_90px_rgba(0,0,0,.42)] sm:p-6" aria-labelledby="auth-title"><div className="mb-5"><h2 id="auth-title" className="text-[20px] font-bold tracking-tight">{mode==='signin'?'Welcome back':'Create your account'}</h2><p className="mt-1 text-[11px] text-slate-500">{mode==='signin'?'Sign in to your account':'Sign up to continue to checkout'}</p></div><div className="mb-5 grid grid-cols-2 rounded-xl border border-white/[.08] bg-black/20 p-1"><button type="button" onClick={()=>{setError('');setMode('signin')}} className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${mode==='signin'?'bg-white/[.1] text-white':'text-slate-500 hover:text-slate-300'}`}>Sign in</button><button type="button" onClick={()=>{setError('');setMode('signup')}} className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${mode==='signup'?'bg-white/[.1] text-white':'text-slate-500 hover:text-slate-300'}`}>Sign up</button></div><form onSubmit={handleSubmit} className="space-y-4">{mode==='signup'&&<div><label htmlFor="full-name" className="mb-1.5 block text-[10px] font-medium text-slate-300">Full name</label><input id="full-name" name="name" autoComplete="name" required placeholder="Your name" className="w-full rounded-xl border border-white/[.1] bg-[var(--surface)] px-3.5 py-3 text-[11px] text-white outline-none transition placeholder:text-slate-600 focus:border-accent/50"/></div>}<div><label htmlFor="email" className="mb-1.5 block text-[10px] font-medium text-slate-300">Email</label><input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" className="w-full rounded-xl border border-white/[.1] bg-[var(--surface)] px-3.5 py-3 text-[11px] text-white outline-none transition placeholder:text-slate-600 focus:border-accent/50"/></div><div><label htmlFor="password" className="mb-1.5 block text-[10px] font-medium text-slate-300">Password</label><div className="relative"><input id="password" name="password" type={showPassword?'text':'password'} autoComplete={mode==='signin'?'current-password':'new-password'} minLength={8} required placeholder="At least 8 characters" className="w-full rounded-xl border border-white/[.1] bg-[var(--surface)] px-3.5 py-3 pr-10 text-[11px] text-white outline-none transition placeholder:text-slate-600 focus:border-accent/50"/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200">{showPassword?<EyeOff size={14}/>:<Eye size={14}/>}</button></div></div><div className="flex items-center justify-between text-[9px] text-slate-500"><span>Secure 30-day session</span>{mode==='signin'&&<Link href="/#support" className="hover:text-slate-300">Need help?</Link>}</div>{error&&<p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/[.08] px-3 py-2 text-[10px] text-red-200">{error}</p>}<button disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-[11px] font-bold text-[#090A0F] transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-60">{isSubmitting?'Please wait…':mode==='signin'?'Continue':'Create account'} {!isSubmitting&&<ArrowRight size={14}/>}</button></form><p className="mt-4 text-center text-[9px] leading-4 text-slate-600">Passwords are securely hashed, and your sign-in session is protected.</p><p className="mt-3 text-center text-[10px] text-slate-500">{mode==='signin'?"Don't have an account?":"Already have an account?"} <button type="button" onClick={()=>{setError('');setMode(mode==='signin'?'signup':'signin')}} className="font-semibold text-slate-200 hover:text-white">{mode==='signin'?'Create one':'Sign in'}</button></p></section>
    </section>
  </main>;
}
