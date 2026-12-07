import { calculatePrice } from '@/app/data/pricing';
import { getDatabase } from '@/app/lib/auth';

export type StoredProduct = {
  id: string; isp: string; title: string; package_name: string; quota: string; price: number;
  label: string; description: string; protocols: string; location: string; validity: string;
  restriction: string; features_json: string; enabled: number; uses_tiers: number; sort_order: number;
};

export function listProducts(includeDisabled = false) {
  const rows = getDatabase().prepare(`SELECT id, isp, title, package_name AS package, quota, price, label, description, protocols, location,
    validity, restriction, features_json AS featuresJson, enabled, uses_tiers AS tiered, sort_order AS sortOrder
    FROM products ${includeDisabled ? '' : 'WHERE enabled = 1'} ORDER BY sort_order, title`).all();
  return rows.map((row: any) => ({ ...row, enabled: Boolean(row.enabled), tiered: Boolean(row.tiered), features: JSON.parse(row.featuresJson || '[]') as string[], tiers: listDataPackages(String(row.id), includeDisabled) }));
}

export function listDataPackages(productId: string, includeDisabled = false) {
  return getDatabase().prepare(`SELECT label, price, enabled, sort_order AS sortOrder FROM product_data_packages WHERE product_id = ? ${includeDisabled ? '' : 'AND enabled = 1'} ORDER BY sort_order, price`).all(productId)
    .map((row: any) => ({ ...row, enabled: Boolean(row.enabled) }));
}

export function priceOrder(planId: string, dataPackage: string, months: number) {
  if (![1, 2, 3].includes(months)) throw new Error('Choose a valid subscription duration.');
  const row = getDatabase().prepare('SELECT * FROM products WHERE id = ? AND enabled = 1').get(planId) as StoredProduct | undefined;
  if (!row) throw new Error('That plan is unavailable. Please select another plan.');
  let monthlyPrice = Number(row.price);
  if (row.uses_tiers) {
    const option = getDatabase().prepare('SELECT price FROM product_data_packages WHERE product_id = ? AND label = ? AND enabled = 1').get(planId, dataPackage);
    if (!option) throw new Error('Choose a valid data package.');
    monthlyPrice = Number(option.price);
  } else if (!row.quota || dataPackage !== row.quota) {
    throw new Error('Choose a valid data package.');
  }
  return {
    plan: { id: row.id, title: row.title, isp: row.isp, package: row.package_name, quota: dataPackage, price: monthlyPrice },
    dataPackage,
    ...calculatePrice(monthlyPrice, months),
  };
}
