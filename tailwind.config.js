/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Orbitron', 'sans-serif'],
        sans: ['Rajdhani', 'sans-serif'],
      },
      colors: {
        carbon: '#090b0f',
        panel: '#111622',
        card: '#161d2d',
        neonRed: '#ff2a4b',
        neonCyan: '#00e5ff',
      },
    },
  },
  plugins: [],
};
