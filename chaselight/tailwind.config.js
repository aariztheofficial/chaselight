/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: v('ink'), soft: v('ink-soft'), mute: v('ink-mute') },
        paper: v('paper'),
        surface: v('surface'),
        line: v('line'),
        side: '#101014',
        accent: v('accent'),
        signal: { DEFAULT: v('signal'), deep: v('accent'), tint: v('signal-tint') },
        'on-signal': v('on-signal'),
        overdue: { DEFAULT: v('overdue'), tint: v('overdue-tint') },
        'on-overdue': v('on-overdue'),
        paid: { DEFAULT: v('paid'), tint: v('paid-tint') },
      },
      fontFamily: {
        sans: [
          'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"',
          'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif',
        ],
      },
      borderRadius: { card: '16px' },
    },
  },
  plugins: [],
};
