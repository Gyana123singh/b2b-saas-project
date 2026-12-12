import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/data/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          navy: '#06132B',
          deep: '#0A1A3A',
          sky: '#0088FF',
          blue: '#2255EE',
          violet: '#6D28D9',
          purple: '#7C3AED',
        },
        obsidian: {
          950: '#040C1E',
          900: '#06132B',
          850: '#0B1B3B',
          800: '#12244B',
        },
      },
      backgroundImage: {
        'grid-pattern-light':
          'linear-gradient(to right, rgba(34, 85, 238, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(34, 85, 238, 0.055) 1px, transparent 1px)',
        'grid-pattern-dark':
          'linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-48': '48px 48px',
      },
    },
  },
  plugins: [],
};

export default config;
