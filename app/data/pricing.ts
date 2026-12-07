export const durationOptions = [
  { months: 1, days: 30, discountRate: 0 },
  { months: 2, days: 60, discountRate: 0.1 },
  { months: 3, days: 90, discountRate: 0.2 },
] as const;

export function calculatePrice(monthlyPrice: number, months: number) {
  const duration = durationOptions.find((option) => option.months === months) ?? durationOptions[0];
  const subtotal = monthlyPrice * duration.months;
  const savings = Math.round(subtotal * duration.discountRate);
  return { subtotal, savings, total: subtotal - savings };
}
