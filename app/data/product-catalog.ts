export type Product = {
  id: string;
  isp: string;
  title: string;
  package: string;
  quota: string;
  price: number;
  label?: string;
  description: string;
  protocols: string;
  location: string;
  validity?: string;
  restriction?: string;
  features?: string[];
  enabled?: boolean;
  tiered?: boolean;
  tiers?: { label: string; price: number; enabled?: boolean }[];
};

export const defaultSltDataPackages = [
  { label: '100 GB', price: 200 },
  { label: '150 GB', price: 250 },
  { label: '200 GB', price: 300 },
  { label: '300 GB', price: 400 },
  { label: 'Unlimited', price: 500 },
];

export const defaultProducts: Product[] = [
  { id: 'slt-zoom', isp: 'SLT', title: 'SLT ZOOM', package: 'Fibre, 4G, ADSL', quota: '', price: 200, label: 'ACTIVE', description: 'SLT Zoom connection plan', protocols: 'VLESS · Trojan', location: 'Singapore 🇸🇬', validity: '1 Month', restriction: 'Restricted', features: ['No Speed Limit', 'Works with Meet Lite/Max', 'Unlimited Device Login'], enabled: true, tiered: true, tiers: defaultSltDataPackages },
  { id: 'slt-netflix', isp: 'SLT', title: 'SLT NETFLIX', package: 'Fibre, 4G, ADSL', quota: '', price: 200, label: 'ACTIVE', description: 'SLT Netflix connection plan', protocols: 'VLESS · Trojan', location: 'Singapore 🇸🇬', validity: '1 Month', restriction: 'Restricted', features: ['No Speed Limit', 'Works with 1080p Netflix Package', 'Unlimited Device Login'], enabled: true, tiered: true, tiers: defaultSltDataPackages },
];
