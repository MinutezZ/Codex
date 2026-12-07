import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--canvas-rgb) / <alpha-value>)',
        panel: 'rgb(var(--surface-rgb) / <alpha-value>)',
        line: 'rgb(var(--stroke-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        'accent-bright': 'rgb(var(--accent-bright-rgb) / <alpha-value>)',
        'accent-hover': 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
        'accent-soft': 'rgb(var(--accent-soft-rgb) / <alpha-value>)',
        success: 'rgb(var(--success-rgb) / <alpha-value>)',
        'success-hover': 'rgb(var(--success-hover-rgb) / <alpha-value>)',
        cyan: {
          400: 'rgb(var(--accent-rgb) / <alpha-value>)',
          500: 'rgb(var(--accent-rgb) / <alpha-value>)',
          600: 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
        },
      },
      fontFamily: { sans: ['Inter', 'Segoe UI Variable', 'Aptos', 'sans-serif'] },
    },
  },
  plugins: [],
};

export default config;
