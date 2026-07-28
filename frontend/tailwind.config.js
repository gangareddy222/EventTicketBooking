/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-deep': '#14121F',
        'surface': '#1E1B2E',
        'surface-light': '#2A2640',
        'coral': '#FF6B4A',
        'teal': '#2DD4BF',
        'cream': '#F1EFEA',
        'muted': '#A8A3BD',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        body: ['Manrope', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}