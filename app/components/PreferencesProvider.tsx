'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Currency = 'LKR' | 'USD';
export type Theme = 'dark' | 'light';

type Preferences = {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  formatPrice: (lkr: number) => string;
};

const PreferencesContext = createContext<Preferences | null>(null);
const USD_LKR_REFERENCE_RATE = 310;

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('LKR');
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    try {
      const savedCurrency = localStorage.getItem('minutez-currency');
      const savedTheme = localStorage.getItem('minutez-theme');
      if (savedCurrency === 'LKR' || savedCurrency === 'USD') setCurrency(savedCurrency);
      if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme);
    } catch { /* Keep the default preferences when storage is unavailable. */ }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try { localStorage.setItem('minutez-theme', theme); } catch { /* Preference remains active for this visit. */ }
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem('minutez-currency', currency); } catch { /* Preference remains active for this visit. */ }
  }, [currency]);

  const value = useMemo<Preferences>(() => ({
    currency,
    setCurrency,
    theme,
    setTheme,
    formatPrice: (lkr) => currency === 'LKR'
      ? `LKR ${Math.round(lkr).toLocaleString('en-LK')}`
      : `USD ${(lkr / USD_LKR_REFERENCE_RATE).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  }), [currency, theme]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const preferences = useContext(PreferencesContext);
  if (!preferences) throw new Error('usePreferences must be used inside PreferencesProvider');
  return preferences;
}
