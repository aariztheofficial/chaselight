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
        raised: v('raised'),
        line: v('line'),
        side: '#0C0C0F',
        accent: v('accent'),
        signal: { DEFAULT: v('signal'), deep: v('accent'), tint: v('signal-tint') },
        'on-signal': v('on-signal'),
        overdue: { DEFAULT: v('overdue'), tint: v('overdue-tint') },
        'on-overdue': v('on-overdue'),
        paid: { DEFAULT: v('paid'), tint: v('paid-tint') },
      },
      fontFamily: {
        sans: [
          '"Manrope Variable"', 'Manrope', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"',
          'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif',
        ],
      },
      borderRadius: { card: '18px' },
    },
  },
  plugins: [],
};
