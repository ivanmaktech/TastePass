/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lavender: {
          50: '#f6f4ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
        },
        pastel: {
          pink: '#f9d5e5',
          blue: '#cfe8ff',
          cream: '#fdf6ec',
          gold: '#e8c987',
          turquoise: '#a8e6e0',
        },
        ink: {
          DEFAULT: '#3b2d5c',
          soft: '#6b5b95',
          faint: '#9c8fc0',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        body: ['"Outfit"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(124, 58, 237, 0.12)',
        'glass-lg': '0 16px 48px rgba(124, 58, 237, 0.18)',
        glow: '0 0 24px rgba(167, 139, 250, 0.45)',
      },
      backgroundImage: {
        'universe':
          'radial-gradient(ellipse 80% 60% at 20% 10%, rgba(196,181,253,0.35), transparent), radial-gradient(ellipse 70% 50% at 85% 20%, rgba(249,213,229,0.4), transparent), radial-gradient(ellipse 90% 70% at 50% 100%, rgba(168,230,224,0.3), transparent), linear-gradient(160deg, #f6f4ff 0%, #ede9fe 35%, #e4e9ff 70%, #dff4f2 100%)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-8px) rotate(2deg)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        drift: {
          '0%': { transform: 'translateY(0) translateX(0)' },
          '50%': { transform: 'translateY(-30px) translateX(12px)' },
          '100%': { transform: 'translateY(0) translateX(0)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 9s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 3s ease-in-out infinite',
        drift: 'drift 14s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
