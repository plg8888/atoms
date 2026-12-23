/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#f6f6f6',
        surface: '#ffffff',
        primary: 'rgb(var(--primary-rgb) / <alpha-value>)',
        primarySoft: 'rgb(var(--primary-soft-rgb) / <alpha-value>)',
        primaryTint: 'rgb(var(--primary-rgb) / 0.08)',
        ink1: 'rgba(12,12,12,0.95)',
        ink2: 'rgba(12,12,12,0.62)',
        ink3: 'rgba(12,12,12,0.42)',
        line: 'rgba(12,12,12,0.08)',
      },
      fontFamily: {
        sans: ['IBM Plex Sans', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 8px 24px -4px rgba(12,12,12,0.08), 0 4px 4px 0 rgba(12,12,12,0.04)',
        soft: '0 1px 4px 0 rgba(12,12,12,0.08)',
        lift: '0 16px 40px -12px rgba(12,12,12,0.18)',
      },
      borderRadius: {
        card: '24px',
        field: '18px',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.22s ease both',
        shimmer: 'shimmer 2s linear infinite',
      },
    },
  },
  plugins: [],
}
