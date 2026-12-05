/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        serif: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#070D1F',
          900: '#0B132B',
          800: '#131E3A',
          700: '#1D2B4F',
        },
        gold: {
          300: '#E7C888',
          400: '#D4A853',
          500: '#C08F38',
          600: '#9E7326',
        },
        ivory: '#FAF9F6',
      },
    },
  },
  plugins: [],
};
