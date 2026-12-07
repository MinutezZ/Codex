'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, LockKeyhole, MessageCircle, Smartphone, Upload, Wallet, X } from 'lucide-react';
import { calculatePrice, durationOptions } from '../data/pricing';
import { defaultProducts, type Product } from '../data/product-catalog';
import MinutezLogo from '../components/MinutezLogo';
const paymentMethods = [
  { name: 'Bank transfer', icon: Wallet, detail: 'Upload your transfer slip' },
  { name: 'eZ Cash', icon: Smartphone, detail: 'Upload your payment receipt' },
  { name: 'Card', icon: CreditCard, detail: 'Upload your payment receipt' },
];

function PaymentModal() {
  const params = useSearchParams();
  const isGift = params.get('type') === 'gift';
  const giftMode = params.get('mode') === 'credit' ? 'store-credit' : 'gift-card';
  const giftAmount = Math.min(50000, Math.max(100, Math.floor(Number(params.get('amount') || 500))));
  const [catalog, setCatalog] = useState<Product[]>(defaultProducts);
  const plan = catalog.find((item) => item.id === params.get('plan')) || defaultProducts.find((item) => item.id === params.get('plan')) || defaultProducts.find((item) => item.id === 'slt-zoom')!;
  const dataPackage = params.get('data');
  const requestedMonths = Number(params.get('months') || 1);
  const months = durationOptions.some((option) => option.months === requestedMonths) ? requestedMonths : 1;
  const couponCode = params.get('coupon') || '';
  const monthlyPrice = isGift ? giftAmount : plan.tiered ? plan.tiers?.find((option) => option.label === dataPackage && option.enabled !== false)?.price ?? plan.price : plan.price;
  const { subtotal, savings, total } = calculatePrice(monthlyPrice, isGift ? 1 : months);
  const orderTitle = isGift ? (giftMode === 'gift-card' ? `Gift Card Amount: Rs. ${giftAmount.toLocaleString('en-LK')}` : `Store Credit: Rs. ${giftAmount.toLocaleString('en-LK')}`) : plan.title;
  const [method, setMethod] = useState('Bank transfer');
  const [slipName, setSlipName] = useState('');
  const [slipError, setSlipError] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentInstructions, setPaymentInstructions] = useState('');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    fetch('/api/products', { cache: 'no-store' }).then((response) => response.json()).then((result) => { if (Array.isArray(result.products)) setCatalog(result.products); }).catch(() => undefined);
    fetch('/api/store-settings', { cache: 'no-store' }).then((response) => response.json()).then((settings) => setPaymentInstructions(settings.paymentInstructions || '')).catch(() => setPaymentInstructions(''));
    fetch('/api/auth/session', { cache: 'no-store' }).then(async (response) => {
      const session = await response.json();
      if (session.user) {
        setEmail(session.user.email || '');
        setAuthReady(true);
        return;
      }
      const destination = window.location.pathname + window.location.search;
      window.location.replace('/login?next=' + encodeURIComponent(destination));
    }).catch(() => {
      const destination = window.location.pathname + window.location.search;
      window.location.replace('/login?next=' + encodeURIComponent(destination));
    });
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const selectedFile = (form.elements.namedItem('payment-slip') as HTMLInputElement | null)?.files?.[0];
    if (!selectedFile) {
      setSlipError('Payment slip required. Please upload your receipt to continue.');
      setNotice('');
      document.getElementById('payment-slip-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!paymentInstructions.trim()) {
      setNotice('Payment account details are not set up yet. Please contact Minutez Store support before paying.');
      return;
    }
    setSlipError('');
    setNotice('');
    setSubmitting(true);
    const payload = new FormData(form);
    payload.set('planId', plan.id);
    payload.set('dataPackage', dataPackage || '');
    payload.set('months', String(months));
    payload.set('paymentMethod', method);
    payload.set('coupon', couponCode);
    if (isGift) { payload.set('orderType', giftMode); payload.set('giftAmount', String(giftAmount)); }
    try {
      const response = await fetch('/api/orders', { method: 'POST', body: payload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not submit your payment slip.');
      window.location.assign(`/account?submitted=${encodeURIComponent(result.order.id)}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not submit your payment slip. Please try again.');
      setSubmitting(false);
    }
  };

  if (!authReady) return <main className="grid min-h-screen place-items-center bg-[var(--canvas)] text-sm text-slate-400">Checking your sign-in…</main>;

  return <main className="fixed inset-0 z-50 isolate min-h-screen overflow-hidden bg-[var(--canvas)] text-white">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_25%,rgba(0,229,255,.11),transparent_42%),linear-gradient(rgba(255,255,255,.018)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.018)_1px,transparent_1px)] bg-[length:auto,56px_56px,56px_56px]"/>
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:p-6">
      <section role="dialog" aria-modal="true" aria-labelledby="payment-title" className="my-auto flex max-h-[90vh] w-full max-w-[440px] flex-col overflow-hidden rounded-[22px] border border-white/[.12] bg-[var(--surface-95)] shadow-[0_28px_100px_rgba(0,0,0,.75),0_0_60px_rgba(0,229,255,.06)] backdrop-blur-2xl">
        <header className="flex shrink-0 items-center justify-between border-b border-white/[.08] px-5 py-4">
          <div className="flex items-center gap-2"><MinutezLogo className="h-7 w-7"/><div><p className="text-[9px] font-semibold uppercase tracking-[.2em] text-accent-bright">Minutez Store</p><h1 id="payment-title" className="mt-1 text-[17px] font-bold tracking-tight">Complete payment</h1></div></div>
          <Link href={isGift ? '/gift-cards' : '/#plans'} aria-label="Close payment" className="rounded-full p-2 text-slate-500 transition hover:bg-white/[.07] hover:text-white"><X size={17}/></Link>
        </header>

        <form onSubmit={submit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="space-y-5 p-4 sm:p-5">
            <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4">
              <div className="flex items-start justify-between gap-3"><div><p className="text-[9px] font-semibold uppercase tracking-[.17em] text-slate-500">Your order</p><h2 className="mt-1.5 text-[14px] font-bold">{orderTitle}</h2><p className="mt-1 text-[10px] text-slate-500">{isGift ? (giftMode === 'gift-card' ? 'Digital Gift Card · code issued after payment approval' : 'Store Credit · added to your wallet after approval') : `${plan.isp}${dataPackage ? ` · ${dataPackage}` : ''}`}</p></div><span className="rounded-full border border-cyan-400/15 bg-cyan-400/[.07] px-2.5 py-1 text-[9px] font-semibold text-cyan-300">{isGift ? 'One-time' : `${months} ${months === 1 ? 'month' : 'months'}`}</span></div>
              <div className="mt-4 space-y-2 border-t border-white/[.07] pt-3 text-[11px]"><div className="flex justify-between text-slate-400"><span>Subtotal</span><span>LKR {subtotal.toLocaleString()}</span></div>{savings > 0 && <div className="flex justify-between text-cyan-300"><span>Duration savings</span><span>− LKR {savings.toLocaleString()}</span></div>}{couponCode && <div className="flex justify-between text-slate-400"><span>Coupon</span><span>{couponCode}</span></div>}<div className="flex items-end justify-between border-t border-white/[.07] pt-3"><span className="text-[9px] font-semibold uppercase tracking-[.18em] text-slate-500">Amount to pay</span><span className="text-[22px] font-extrabold tracking-tight">{total.toLocaleString()} <span className="text-[10px] font-semibold text-slate-500">LKR</span></span></div></div>
            </div>

            <div><div className="mb-2.5 flex items-center justify-between"><h2 className="text-[11px] font-semibold">Choose payment method</h2><span className="flex items-center gap-1 text-[9px] text-slate-500"><LockKeyhole size={10}/> Secure checkout</span></div><div className="grid grid-cols-3 gap-2">{paymentMethods.map(({ name, icon: Icon, detail }) => <button type="button" key={name} onClick={() => { setMethod(name); setNotice(''); }} aria-pressed={method === name} className={`min-h-[76px] rounded-xl border p-2 text-left transition ${method === name ? 'border-accent/55 bg-accent/[.08] shadow-[0_0_18px_rgba(0,229,255,.08)]' : 'border-white/[.08] bg-black/20 hover:border-white/[.17]'}`}><Icon size={16} className={method === name ? 'text-accent-bright' : 'text-slate-500'}/><span className="mt-2 block text-[10px] font-semibold text-white">{name}</span><span className="mt-0.5 block text-[8px] leading-3 text-slate-500">{detail}</span></button>)}</div></div>

            <div className="rounded-xl border border-white/[.08] bg-[var(--surface)] p-3.5"><p className="text-[10px] font-semibold text-slate-200">Payment instructions</p>{paymentInstructions?<p className="mt-1.5 whitespace-pre-wrap text-[10px] leading-5 text-slate-400">{paymentInstructions}</p>:<p className="mt-1.5 text-[10px] leading-5 text-amber-200/75">Payment account details have not been configured. Please contact Minutez Store before making a payment.</p>}<div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300/15 bg-amber-300/[.045] p-2.5 text-[9px] leading-4 text-amber-100/75"><MessageCircle size={12} className="mt-0.5 shrink-0 text-amber-200/80"/>After submitting, stay signed in while an admin checks your slip. Your V2Ray link will appear in your account after approval.</div></div>

            <div className="grid gap-3 sm:grid-cols-2"><div><label htmlFor="payment-phone" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[.12em] text-slate-500">WhatsApp number</label><input id="payment-phone" name="phone" value={phone} onChange={(event) => setPhone(event.target.value)} required type="tel" autoComplete="tel" placeholder="+94 7X XXX XXXX" className="w-full rounded-xl border border-white/[.1] bg-black/25 px-3 py-2.5 text-[11px] outline-none placeholder:text-slate-600 focus:border-accent/50"/></div><div><label htmlFor="payment-email" className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[.12em] text-slate-500">Email</label><input id="payment-email" name="email" value={email} onChange={(event) => setEmail(event.target.value)} required type="email" autoComplete="email" placeholder="you@example.com" className="w-full rounded-xl border border-white/[.1] bg-black/25 px-3 py-2.5 text-[11px] outline-none placeholder:text-slate-600 focus:border-accent/50"/></div></div>

            <div id="payment-slip-section"><div className="mb-1.5 flex items-center justify-between"><label htmlFor="payment-slip" className="text-[9px] font-semibold uppercase tracking-[.15em] text-slate-500">Payment slip <span className="text-accent-bright">Required</span></label><span className="text-[9px] text-slate-600">JPG, PNG or PDF</span></div><label htmlFor="payment-slip" className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-3.5 py-3 transition ${slipError ? 'border-red-400/60 bg-red-500/[.055] shadow-[0_0_22px_rgba(239,68,68,.08)]' : slipName ? 'border-cyan-400/30 bg-cyan-400/[.04]' : 'border-white/[.15] bg-black/20 hover:border-accent/40 hover:bg-accent/[.035]'}`}><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-white/[.035] ${slipError ? 'border-red-400/25 text-red-300' : 'border-white/[.08] text-slate-300'}`}><Upload size={15}/></span><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-semibold text-white">{slipName || 'Upload your payment slip'}</span><span className="mt-0.5 block text-[9px] text-slate-500">{slipName ? 'Ready to attach' : 'Choose a file from this device'}</span></span><span className={`rounded-lg border px-2.5 py-1.5 text-[9px] font-semibold ${slipError ? 'border-red-400/30 text-red-200' : 'border-white/[.1] text-slate-300'}`}>Browse</span></label><input id="payment-slip" name="slip" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="sr-only" onChange={(event) => { setSlipName(event.target.files?.[0]?.name || ''); setSlipError(''); setNotice(''); }}/>{slipError && <p role="alert" className="mt-2 flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-500/[.075] px-3 py-2.5 text-[10px] font-medium leading-4 text-red-200"><AlertCircle size={14} className="mt-0.5 shrink-0 text-red-400"/><span>{slipError}</span></p>}</div>

            {notice && <p role="status" className="rounded-xl border border-amber-300/15 bg-amber-300/[.05] px-3 py-2.5 text-[10px] leading-4 text-amber-100/80">{notice}</p>}
            <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3.5 text-[11px] font-bold text-[#090A0F] shadow-[0_7px_24px_rgba(0,229,255,.16)] transition hover:bg-cyan-600 disabled:cursor-wait disabled:opacity-60"><CheckCircle2 size={15}/>{submitting ? 'Sending your slip…' : `Submit payment slip · LKR ${total.toLocaleString()}`}</button>
            <p className="text-center text-[9px] leading-4 text-slate-600">Your payment slip is stored privately for manual review. V2Ray details are only released after approval.</p>
          </div>
        </form>
        <div className="flex shrink-0 items-center justify-between border-t border-white/[.07] px-4 py-3 text-[9px] text-slate-600"><Link href={isGift ? '/gift-cards' : '/#plans'} className="inline-flex items-center gap-1.5 transition hover:text-slate-300"><ArrowLeft size={11}/>{isGift ? 'Back to gift cards' : 'Back to plans'}</Link><span>Minutez Store · Secure checkout</span></div>
      </section>
    </div>
  </main>;
}

export default function CheckoutPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[var(--canvas)] text-sm text-slate-400">Loading payment…</main>}><PaymentModal/></Suspense>;
}
