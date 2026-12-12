const olive = {
  50: '#f5f7ed',
  100: '#edf0e0',
  200: '#dce4c3',
  300: '#c8d39d',
  400: '#a8bb72',
  500: '#718747',
  600: '#536832',
  700: '#42532b',
  800: '#344224',
  900: '#28331e',
  950: '#1a2114',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: olive,
        indigo: olive,
        purple: olive,
        sky: olive,
        amber: {
          50: '#FDF7F4',
          100: '#FCECE3',
          200: '#F2C4B3',
          300: '#F2C4B3',
          400: '#F2BC79',
          500: '#E5A353',
          600: '#C88535',
          700: '#965817',
          800: '#783f15',
          900: '#573016',
          950: '#302015',
        },
        // Legacy slate utilities use warm neutrals to match the Civic surfaces.
        slate: {
          50: '#faf9f5',
          100: '#f1f0e9',
          200: '#e2e0d6',
          300: '#cdcabf',
          400: '#aaa99a',
          500: '#727265',
          600: '#595a50',
          700: '#414238',
          800: '#2d2e26',
          900: '#20211b',
          950: '#131410',
        },
        emerald: {
          500: '#10b981',
          600: '#059669',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
