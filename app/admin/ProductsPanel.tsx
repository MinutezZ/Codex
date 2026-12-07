'use client';

import { useEffect, useState } from 'react';
import { Check, Plus, Save, ToggleLeft, ToggleRight, Trash2, X } from 'lucide-react';
import type { Product } from '../data/product-catalog';

type PackageOption = { label: string; price: number; enabled: boolean };
type EditableProduct = Omit<Product, 'tiers'> & { enabled: boolean; tiered: boolean; tiers: PackageOption[] };
type NewPlan = Pick<Product, 'isp'|'title'|'package'|'quota'|'price'|'description'|'protocols'|'location'|'validity'>;

const inputClass = 'mt-1.5 w-full rounded-xl border border-white/[.1] bg-[var(--surface)] px-3 py-2.5 text-[11px] text-white outline-none transition placeholder:text-slate-600 focus:border-accent/45';

export default function ProductsPanel() {
  const [products, setProducts] = useState<EditableProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(false);
  const [newPlan, setNewPlan] = useState<NewPlan>({ isp: 'SLT', title: '', package: '', quota: '100 GB', price: 200, description: '', protocols: 'VLESS · VMess', location: 'Singapore 🇸🇬', validity: '1 Month' });

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load product settings.');
      setProducts(result.products || []);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not load product settings.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const patchProduct = (id: string, patch: Partial<EditableProduct>) => setProducts((current) => current.map((product) => product.id === id ? { ...product, ...patch } : product));
  const saveProduct = async (product: EditableProduct) => {
    setSaving(product.id); setNotice('');
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(product) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this plan.');
      const tierResponse = await fetch(`/api/admin/products/${product.id}/tiers`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ packages: product.tiers || [] }) });
      const tierResult = await tierResponse.json();
      if (!tierResponse.ok) throw new Error(tierResult.error || 'Plan details saved, but its price tiers could not be saved.');
      setNotice(`${product.title} saved. The storefront and checkout now use these details.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save this plan.'); }
    finally { setSaving(''); }
  };

  const createProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving('create'); setNotice('');
    try {
      const response = await fetch('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(newPlan) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not add this plan.');
      setProducts((current) => [...current, result.product]);
      setNotice(`${result.product.title} added to the catalogue and is now visible in the store.`);
      setNewPlan({ isp: 'SLT', title: '', package: '', quota: '100 GB', price: 200, description: '', protocols: 'VLESS · VMess', location: 'Singapore 🇸🇬', validity: '1 Month' });
      setAdding(false);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not add this plan.'); }
    finally { setSaving(''); }
  };

  const deleteProduct = async (product: EditableProduct) => {
    if (!window.confirm(`Remove “${product.title}” from the plan catalogue? Existing order history will be kept.`)) return;
    setSaving(`delete-${product.id}`); setNotice('');
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not remove this plan.');
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setNotice(`${product.title} removed from the active catalogue. Existing orders remain in the records.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not remove this plan.'); }
    finally { setSaving(''); }
  };

  const toggleTiers = (product: EditableProduct, tiered: boolean) => patchProduct(product.id, { tiered, tiers: tiered && !product.tiers?.length ? [{ label: product.quota || '100 GB', price: product.price, enabled: true }] : product.tiers });
  const patchTier = (productId: string, index: number, patch: Partial<PackageOption>) => setProducts((current) => current.map((product) => product.id === productId ? { ...product, tiers: (product.tiers || []).map((tier, tierIndex) => tierIndex === index ? { ...tier, ...patch } : tier) } : product));
  const addTier = (product: EditableProduct) => patchProduct(product.id, { tiered: true, tiers: [...(product.tiers || []), { label: `New option ${(product.tiers || []).length + 1}`, price: 0, enabled: true }] });

  if (loading) return <div className="mt-5 h-36 animate-pulse rounded-2xl border border-white/[.06] bg-white/[.025]"/>;
  return <div className="mt-5 space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Plan catalogue</h2><p className="mt-1 max-w-2xl text-[10px] leading-5 text-slate-500">Edit names, prices, ISP packages, data, server details and card features. Add as many network plans as you need; new plans appear on the storefront and are checked again at checkout.</p></div><button type="button" onClick={()=>setAdding((current)=>!current)} className="inline-flex items-center gap-2 rounded-xl bg-accent px-3.5 py-2.5 text-[10px] font-bold text-white">{adding?<X size={13}/>:<Plus size={13}/>} {adding?'Cancel':'Add plan'}</button></div>
    {adding&&<form onSubmit={(event)=>void createProduct(event)} className="glass rounded-2xl p-4 sm:p-5"><div className="mb-4"><h3 className="text-sm font-semibold">New catalogue plan</h3><p className="mt-1 text-[10px] text-slate-500">Create an ISP plan card. Compatible ISP package and short description are optional; you can edit all fields or hide the plan later.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><Field label="ISP / network"><input required maxLength={160} className={inputClass} value={newPlan.isp} onChange={(event)=>setNewPlan((current)=>({...current,isp:event.target.value}))} placeholder="e.g. Dialog"/></Field><Field label="Plan name"><input required maxLength={160} className={inputClass} value={newPlan.title} onChange={(event)=>setNewPlan((current)=>({...current,title:event.target.value}))} placeholder="e.g. Dialog Zoom"/></Field><Field label="Compatible ISP package (optional)"><input maxLength={160} className={inputClass} value={newPlan.package} onChange={(event)=>setNewPlan((current)=>({...current,package:event.target.value}))} placeholder="Optional compatible bundle"/></Field><Field label="Data allowance"><input required maxLength={160} className={inputClass} value={newPlan.quota} onChange={(event)=>setNewPlan((current)=>({...current,quota:event.target.value}))} placeholder="e.g. 100 GB"/></Field><Field label="Price (LKR / month)"><input required type="number" min="0" max="10000000" step="1" className={inputClass} value={newPlan.price} onChange={(event)=>setNewPlan((current)=>({...current,price:Number(event.target.value)}))}/></Field><Field label="Server location"><input required maxLength={160} className={inputClass} value={newPlan.location} onChange={(event)=>setNewPlan((current)=>({...current,location:event.target.value}))}/></Field><Field label="Validity"><input required maxLength={80} className={inputClass} value={newPlan.validity} onChange={(event)=>setNewPlan((current)=>({...current,validity:event.target.value}))}/></Field><Field label="Protocols"><input required maxLength={160} className={inputClass} value={newPlan.protocols} onChange={(event)=>setNewPlan((current)=>({...current,protocols:event.target.value}))}/></Field><Field label="Short description (optional)"><input maxLength={400} className={inputClass} value={newPlan.description} onChange={(event)=>setNewPlan((current)=>({...current,description:event.target.value}))} placeholder="Optional short plan summary"/></Field></div><div className="mt-4 flex justify-end"><button disabled={saving!==''} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[10px] font-bold text-black disabled:opacity-50"><Plus size={13}/>{saving==='create'?'Adding…':'Add to catalogue'}</button></div></form>}
    {notice&&<p role="status" className="rounded-xl border border-accent/20 bg-accent/[.06] px-3.5 py-3 text-[10px] text-red-100">{notice}</p>}
    <div className="space-y-3">{products.map((product)=><details key={product.id} className="glass group rounded-2xl"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 [&::-webkit-details-marker]:hidden"><span className="min-w-0"><span className="block truncate text-[9px] font-semibold uppercase tracking-[.15em] text-slate-500">{product.isp} · {product.id}</span><span className="mt-1 block truncate text-sm font-semibold">{product.title} <span className="font-normal text-slate-500">· {product.package}</span></span><span className="mt-1 block text-[10px] text-slate-500">{product.tiered ? `${product.tiers.filter((tier)=>tier.enabled).length} active price tiers` : product.quota} · LKR {Number(product.price).toLocaleString()}</span></span><span className={`shrink-0 rounded-full border px-2.5 py-1 text-[8px] font-semibold ${product.enabled?'border-cyan-300/20 bg-cyan-300/[.06] text-cyan-200':'border-white/[.1] text-slate-500'}`}>{product.enabled?'LIVE':'HIDDEN'}</span></summary>
      <div className="border-t border-white/[.07] p-4 sm:p-5"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Plan display name"><input className={inputClass} value={product.title} onChange={(event)=>patchProduct(product.id,{title:event.target.value})}/></Field>
        <Field label="ISP / network"><input className={inputClass} value={product.isp} onChange={(event)=>patchProduct(product.id,{isp:event.target.value})}/></Field>
        <Field label="Compatible ISP package"><input className={inputClass} value={product.package} onChange={(event)=>patchProduct(product.id,{package:event.target.value})}/></Field>
        <Field label={product.tiered?'Fallback price (LKR / month)':'Price (LKR / month)'}><input className={inputClass} type="number" min="0" step="1" value={product.price} onChange={(event)=>patchProduct(product.id,{price:Number(event.target.value)})}/></Field>
        <Field label="Data allowance"><input className={inputClass} value={product.quota} disabled={product.tiered} onChange={(event)=>patchProduct(product.id,{quota:event.target.value})} placeholder={product.tiered?'Managed in plan price tiers':'e.g. 100 GB'}/></Field>
        <Field label="Card badge"><input className={inputClass} value={product.label||''} onChange={(event)=>patchProduct(product.id,{label:event.target.value})} placeholder="Optional"/></Field>
        <Field label="Card description"><input className={inputClass} value={product.description} onChange={(event)=>patchProduct(product.id,{description:event.target.value})}/></Field>
        <Field label="Protocols"><input className={inputClass} value={product.protocols} onChange={(event)=>patchProduct(product.id,{protocols:event.target.value})}/></Field>
        <Field label="Server location"><input className={inputClass} value={product.location} onChange={(event)=>patchProduct(product.id,{location:event.target.value})}/></Field>
        <Field label="Validity"><input className={inputClass} value={product.validity||''} onChange={(event)=>patchProduct(product.id,{validity:event.target.value})} placeholder="1 Month"/></Field>
        <Field label="P2P / torrent note"><input className={inputClass} value={product.restriction||''} onChange={(event)=>patchProduct(product.id,{restriction:event.target.value})} placeholder="Optional"/></Field>
        <Field label="Card features (one per line)"><textarea className={`${inputClass} min-h-[78px] resize-y`} value={(product.features||[]).join('\n')} onChange={(event)=>patchProduct(product.id,{features:event.target.value.split('\n').map((value)=>value.trim()).filter(Boolean)})}/></Field>
      </div><TierEditor product={product} onToggle={(enabled)=>toggleTiers(product,enabled)} onAdd={()=>addTier(product)} onPatch={(index,patch)=>patchTier(product.id,index,patch)} onRemove={(index)=>patchProduct(product.id,{tiers:product.tiers.filter((_,tierIndex)=>tierIndex!==index)})}/><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[.06] pt-4"><button type="button" onClick={()=>patchProduct(product.id,{enabled:!product.enabled})} className="inline-flex items-center gap-2 text-[10px] font-medium text-slate-300">{product.enabled?<ToggleRight size={20} className="text-cyan-300"/>:<ToggleLeft size={20} className="text-slate-500"/>}{product.enabled?'Visible in store':'Hidden from store'}</button><div className="flex items-center gap-2"><button type="button" disabled={saving!==''} onClick={()=>void deleteProduct(product)} className="inline-flex items-center gap-2 rounded-xl border border-red-300/15 px-3.5 py-2.5 text-[10px] font-semibold text-red-200 hover:bg-red-500/[.07] disabled:opacity-50"><Trash2 size={13}/>{saving===`delete-${product.id}`?'Removing…':'Remove plan'}</button><button type="button" disabled={saving!==''} onClick={()=>void saveProduct(product)} className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-[10px] font-bold text-white disabled:opacity-50"><Save size={13}/>{saving===product.id?'Saving…':'Save plan'}</button></div></div></div>
    </details>)}</div>
  </div>;
}

function TierEditor({ product, onToggle, onAdd, onPatch, onRemove }: { product: EditableProduct; onToggle: (enabled: boolean) => void; onAdd: () => void; onPatch: (index: number, patch: Partial<PackageOption>) => void; onRemove: (index: number) => void }) {
  return <section className="mt-4 rounded-2xl border border-white/[.07] bg-black/20 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xs font-semibold">Data and price options</h3><p className="mt-1 text-[10px] text-slate-500">Create GB tiers for this plan. Each option’s price is used to calculate checkout totals.</p></div><label className="flex cursor-pointer items-center gap-2 text-[10px] font-medium text-slate-300"><input type="checkbox" checked={product.tiered} onChange={(event)=>onToggle(event.target.checked)} className="accent-[#00E5FF]"/>Use price tiers</label></div>
    {product.tiered&&<><div className="mt-4 space-y-2">{product.tiers.map((tier,index)=><div key={`${tier.label}-${index}`} className="grid grid-cols-[minmax(0,1fr)_minmax(88px,110px)_auto_auto] items-center gap-2 rounded-xl border border-white/[.06] bg-[var(--surface)] p-2"><input aria-label="Data tier name" className="min-w-0 rounded-lg border border-white/[.08] bg-[var(--surface)] px-2.5 py-2 text-[10px] text-white outline-none focus:border-accent/40" value={tier.label} onChange={(event)=>onPatch(index,{label:event.target.value})} placeholder="e.g. 100 GB"/><label className="flex items-center gap-1 text-[8px] text-slate-500">LKR<input aria-label="Data tier price" type="number" min="0" step="1" className="w-[62px] rounded-lg border border-white/[.08] bg-[var(--surface)] px-2 py-2 text-[10px] text-white outline-none focus:border-accent/40" value={tier.price} onChange={(event)=>onPatch(index,{price:Number(event.target.value)})}/></label><button type="button" aria-label={tier.enabled?'Disable tier':'Enable tier'} onClick={()=>onPatch(index,{enabled:!tier.enabled})} className={`text-[8px] ${tier.enabled?'text-cyan-300':'text-slate-600'}`}>{tier.enabled?'LIVE':'OFF'}</button><button type="button" aria-label="Remove tier" onClick={()=>onRemove(index)} className="rounded-md px-2 py-1 text-[12px] text-slate-600 hover:bg-red-400/10 hover:text-red-300">×</button></div>)}{product.tiers.length===0&&<p className="rounded-xl border border-amber-300/10 bg-amber-300/[.035] p-3 text-[10px] text-amber-100/70">Add at least one active tier before customers can purchase this plan.</p>}</div><div className="mt-3 flex justify-end"><button type="button" onClick={onAdd} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[.1] px-3 py-2 text-[9px] font-semibold text-slate-300 hover:bg-white/[.05]"><Plus size={12}/>Add tier</button></div></>}
  </section>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-[9px] font-semibold uppercase tracking-[.11em] text-slate-500">{label}{children}</label>; }
