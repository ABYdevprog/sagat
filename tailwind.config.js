/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#FBF8EE',
          100: '#F6EFCF',
          200: '#ECDC9D',
          300: '#DFC46A',
          400: '#D4AD43',
          500: '#C59A27',
          600: '#A3791B',
          700: '#7E5916',
          800: '#644417',
          900: '#523717',
        },
        obsidian: {
          800: '#1A1D20',
          900: '#111315',
          950: '#0A0B0D',
        },
      },
      fontFamily: {
        serif: ['Cinzel', 'Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
