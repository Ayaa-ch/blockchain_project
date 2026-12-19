/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '1rem',
        sm: '1.5rem',
        lg: '2rem',
        xl: '2.5rem',
      },
    },
    extend: {
      colors: {
        // Palette de marque — bleu nuit #0F2A4A, émeraude #10B981, or doux #C9A227
        navy: {
          50: '#F2F6FA',
          100: '#E3EBF4',
          200: '#C3D3E6',
          300: '#96B2D1',
          400: '#638BB5',
          500: '#3F6B9A',
          600: '#2D5480',
          700: '#244268',
          800: '#1B3456',
          900: '#0F2A4A',
          950: '#081A30',
          DEFAULT: '#0F2A4A',
        },
        brand: {
          navy: '#0F2A4A',
          emerald: {
            50: '#ECFDF5',
            100: '#D1FAE5',
            200: '#A7F3D0',
            300: '#6EE7B7',
            400: '#34D399',
            500: '#10B981',
            600: '#059669',
            700: '#047857',
            800: '#065F46',
            900: '#064E3B',
            DEFAULT: '#10B981',
          },
          gold: {
            50: '#FBF7E8',
            100: '#F5EBC7',
            200: '#EBD58E',
            300: '#E2C163',
            400: '#D4AE3D',
            500: '#C9A227',
            600: '#A8851D',
            700: '#836615',
            800: '#5E490F',
            900: '#3D3009',
            DEFAULT: '#C9A227',
          },
          danger: {
            50: '#FEF2F2',
            100: '#FEE2E2',
            200: '#FECACA',
            300: '#FCA5A5',
            400: '#F87171',
            500: '#EF4444',
            600: '#DC2626',
            700: '#B91C1C',
            800: '#991B1B',
            900: '#7F1D1D',
            DEFAULT: '#DC2626',
          },
          warning: {
            50: '#FFFBEB',
            100: '#FEF3C7',
            200: '#FDE68A',
            300: '#FCD34D',
            400: '#FBBF24',
            500: '#F59E0B',
            600: '#D97706',
            700: '#B45309',
            800: '#92400E',
            900: '#78350F',
            DEFAULT: '#F59E0B',
          },
        },
        // Jetons sémantiques (pilotés par les variables CSS de index.css → mode sombre automatique)
        surface: 'rgb(var(--surface) / <alpha-value>)',
        raised: 'rgb(var(--surface-raised) / <alpha-value>)',
        subtle: 'rgb(var(--surface-subtle) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
          subtle: 'rgb(var(--ink-subtle) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -14px rgba(15, 42, 74, 0.16)',
        card: '0 2px 6px rgba(15, 23, 42, 0.04), 0 18px 40px -24px rgba(15, 42, 74, 0.28)',
        float: '0 28px 70px -24px rgba(8, 26, 48, 0.45)',
        glow: '0 0 0 1px rgba(16, 185, 129, 0.14), 0 14px 34px -14px rgba(16, 185, 129, 0.45)',
        'gold-glow': '0 0 0 1px rgba(201, 162, 39, 0.2), 0 14px 34px -14px rgba(201, 162, 39, 0.45)',
      },
      backgroundImage: {
        'grid-soft':
          'linear-gradient(to right, rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
        'hero-overlay':
          'linear-gradient(100deg, rgba(8, 26, 48, 0.96) 0%, rgba(15, 42, 74, 0.9) 38%, rgba(15, 42, 74, 0.55) 70%, rgba(15, 42, 74, 0.3) 100%)',
      },
      backgroundSize: {
        grid: '40px 40px',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-scale': {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        'check-pop': {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '60%': { transform: 'scale(1.12)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-16px)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        'confetti-fall': {
          '0%': { transform: 'translate3d(0, 0, 0) rotate(0deg)', opacity: '1' },
          '80%': { opacity: '1' },
          '100%': { transform: 'translate3d(var(--confetti-x, 0px), var(--confetti-y, 320px), 0) rotate(var(--confetti-r, 540deg))', opacity: '0' },
        },
        'progress-stripes': {
          from: { backgroundPosition: '1rem 0' },
          to: { backgroundPosition: '0 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out both',
        'fade-up': 'fade-up 450ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in-scale': 'fade-in-scale 200ms ease-out both',
        shimmer: 'shimmer 1.6s infinite',
        'slide-in-right': 'slide-in-right 220ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'check-pop': 'check-pop 320ms cubic-bezier(0.22, 1.4, 0.36, 1) both',
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 9s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 1.8s ease-in-out infinite',
        'confetti-fall': 'confetti-fall var(--confetti-duration, 1600ms) cubic-bezier(0.2, 0.6, 0.4, 1) forwards',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
