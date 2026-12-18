/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#13222B', soft: '#3B4D57', mute: '#5F707A' },
        paper: '#F5F6F3',
        surface: '#FFFFFF',
        line: '#DCE1DC',
        signal: { DEFAULT: '#F2A900', deep: '#8A5A00', tint: '#FFF3D1' },
        overdue: { DEFAULT: '#B3261E', tint: '#FCE9E7' },
        paid: { DEFAULT: '#1B7A4B', tint: '#E2F3EA' },
      },
      fontFamily: {
        sans: [
          'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"',
          'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif',
        ],
      },
      borderRadius: { card: '14px' },
    },
  },
  plugins: [],
};
