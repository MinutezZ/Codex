import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { legalPolicies } from '../data/legal-policies';
import SiteFooter from './SiteFooter';

export default function LegalPolicyPage({ slug }: { slug: keyof typeof legalPolicies }) {
  const policy = legalPolicies[slug];

  return <><main className="relative isolate min-h-screen flex-1 overflow-hidden px-4 pb-24 pt-32 text-[var(--text-primary)] sm:px-6 sm:pt-36">
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(0,229,255,.1),transparent_68%)]"/>
    <article className="mx-auto max-w-4xl">
      <Link href="/#top" className="inline-flex items-center gap-2 rounded-full border border-[var(--stroke)] bg-[var(--surface-80)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--accent)]/40 hover:text-[var(--text-primary)]"><ArrowLeft size={14}/> Back to Minutez Store</Link>
      <header className="mt-8 border-b border-[var(--stroke)] pb-7 sm:mt-10 sm:pb-9">
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/20 bg-[var(--accent)]/[.07] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.18em] text-[var(--accent)]"><ShieldCheck size={13}/> Minutez Store · Legal</span>
        <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{policy.title}</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--text-muted)] sm:text-base">{policy.summary}</p>
        <p className="mt-5 text-[11px] font-medium text-[var(--text-muted)]">Last updated: December 7, 2026</p>
      </header>
      <div className="mt-6 divide-y divide-[var(--stroke)] overflow-hidden rounded-2xl border border-[var(--stroke)] bg-[var(--surface-80)] px-5 backdrop-blur-xl sm:px-8">
        {policy.sections.map((section, index) => <section key={section.heading} className="py-6 sm:py-7">
          <h2 className="flex items-start gap-3 text-base font-semibold tracking-tight sm:text-lg"><span className="mt-0.5 font-mono text-xs text-[var(--accent)]">{String(index + 1).padStart(2, '0')}</span>{section.heading}</h2>
          {section.paragraphs?.length ? <div className="mt-3 space-y-3 pl-7 text-sm leading-7 text-[var(--text-muted)]">{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}
          {section.bullets && <ul className="mt-3 space-y-2 pl-7 text-sm leading-7 text-[var(--text-muted)]">{section.bullets.map((bullet) => <li key={bullet} className="flex gap-2"><span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"/>{bullet}</li>)}</ul>}
        </section>)}
      </div>
      <div className="mt-6 flex flex-col justify-between gap-3 rounded-2xl border border-[var(--stroke)] bg-[var(--surface-80)] p-5 text-sm sm:flex-row sm:items-center sm:px-6">
        <p className="text-[var(--text-muted)]">Need help with a policy or an order?</p>
        <Link href="/#support" className="inline-flex items-center gap-2 font-semibold text-[var(--accent)] transition hover:opacity-80">Contact Minutez Store support <ArrowUpRight size={14}/></Link>
      </div>
      <nav aria-label="Legal policies" className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-xs text-[var(--text-muted)]">{Object.entries(legalPolicies).map(([path, item]) => <Link key={path} href={`/${path}`} className={`transition hover:text-[var(--accent)] ${path === slug ? 'font-semibold text-[var(--accent)]' : ''}`}>{item.title}</Link>)}</nav>
    </article>
  </main><SiteFooter/></>;
}
