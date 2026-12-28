/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: '#fbf3e2', deep: '#f2e4c9', edge: '#dfcba6' },
        ink: { DEFAULT: '#3d3228', soft: '#6b5a49', faint: '#8b7862' },
        clay: { DEFAULT: '#b9583a', deep: '#97432a', soft: '#f1cfbd' },
        moss: { DEFAULT: '#4f7259', deep: '#35513f', soft: '#d5e2cc' },
        honey: { DEFAULT: '#e2a84a', soft: '#f8e3b4' },
      },
      fontFamily: {
        display: ['"Averia Serif Libre"', 'Georgia', 'serif'],
        body: ['"Nunito Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        paper: '0 1px 0 rgba(255,255,255,.7) inset, 0 14px 40px -12px rgba(48,32,18,.45), 0 2px 6px rgba(48,32,18,.16)',
      },
    },
  },
  plugins: [],
}
