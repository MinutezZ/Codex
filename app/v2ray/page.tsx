import { redirect } from 'next/navigation';

export default function V2RayPage({ searchParams }: { searchParams?: { q?: string } }) {
  const query = typeof searchParams?.q === 'string' ? searchParams.q.trim() : '';
  redirect(query ? `/?q=${encodeURIComponent(query)}#v2ray-plans` : '/#v2ray-plans');
}
