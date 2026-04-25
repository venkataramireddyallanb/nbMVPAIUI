/**
 * Tailwind config — premium design tokens for the "Elegant and Bountiful"
 * nicheBrains UI. Uses a sophisticated indigo/amber palette with dense
 * typography scales and glassy surfaces.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        // Brand core — deep indigo "midnight" family.
        midnight: {
          50:  '#eef1fa',
          100: '#d3daf3',
          200: '#a6b5e7',
          300: '#7a91dc',
          400: '#4e6cd1',
          500: '#2f4cb6',
          600: '#253b8f',
          700: '#1b2c69',
          800: '#111c43',
          900: '#080e23',
        },
        // Accent — warm amber for highlights, success chips, CTAs.
        amber_ink: {
          50:  '#fef7e6',
          100: '#fceecd',
          300: '#f1c761',
          500: '#d9a13b',
          700: '#8c6418',
        },
        // Semantic
        success: '#2f9e68',
        warning: '#d98c14',
        danger:  '#c94141',
        // Neutral paper
        paper: '#f8f7f3',
        // Evidence-tier chip colours — one per L-layer
        evidence: {
          L0a: '#9ca3af',
          L0b: '#6b7280',
          L1:  '#4e6cd1',
          L2:  '#2f4cb6',
          L3:  '#d9a13b',
          L4:  '#2f9e68',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'nb-soft': '0 1px 2px rgba(8,14,35,.05), 0 4px 20px rgba(8,14,35,.06)',
        'nb-lift': '0 8px 40px rgba(8,14,35,.12)',
      },
      backgroundImage: {
        'nb-gradient': 'linear-gradient(135deg, #0f1a42 0%, #1b2c69 48%, #2f4cb6 100%)',
      },
    },
  },
  plugins: [],
};
