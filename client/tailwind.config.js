/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d9e2f2',
          200: '#b3c5e6',
          300: '#809fd4',
          400: '#4a73be',
          500: '#2751a3',
          600: '#1e3a8a',
          700: '#172e6e',
          800: '#0f2c59',
          900: '#0a1e3d',
          950: '#061224',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 44, 89, 0.06), 0 1px 2px rgba(15, 44, 89, 0.04)',
        elevated: '0 10px 25px -5px rgba(15, 44, 89, 0.1), 0 8px 10px -6px rgba(15, 44, 89, 0.05)',
      },
    },
  },
  plugins: [],
};
