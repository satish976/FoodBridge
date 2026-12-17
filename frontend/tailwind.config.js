/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#166534',
          secondary: '#16A34A',
          accent: '#F59E0B',
          bg: '#F8FAF7',
          surface: '#FFFFFF',
          text: '#1F2937',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(16, 24, 40, 0.06), 0 1px 2px -1px rgba(16, 24, 40, 0.04)',
        soft: '0 8px 24px -4px rgba(22, 101, 52, 0.08)',
      },
    },
  },
  plugins: [],
};
