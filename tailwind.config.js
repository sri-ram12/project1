/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: 'oklch(0.97 0.02 250)',
          100: 'oklch(0.93 0.05 250)',
          500: 'oklch(0.55 0.18 250)',
          600: 'oklch(0.48 0.19 255)',
          700: 'oklch(0.42 0.18 255)',
          900: 'oklch(0.25 0.14 255)',
        },
      },
    },
  },
  plugins: [],
};
