'use client';

import { useId } from 'react';

export default function MinutezLogo({ className = 'h-9 w-9' }: { className?: string }) {
  const gradientId = `minutez-logo-${useId().replace(/:/g, '')}`;
  return <svg className={className} viewBox="0 0 44 44" fill="none" role="img" aria-label="Minutez Store">
    <defs><linearGradient id={gradientId} x1="5" y1="5" x2="39" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#00E5FF"/><stop offset="1" stopColor="#0284C7"/></linearGradient></defs>
    <path d="M5 37V8h7l10 12L32 8h7v29h-8V20L22 31 13 20v17H5Z" fill={`url(#${gradientId})`}/>
    <path d="m23 13-5 10h5l-2 8 9-13h-6l3-5h-4Z" fill="#090A0F" fillOpacity=".8"/>
  </svg>;
}
