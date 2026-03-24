/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        apple: {
          blue:    '#007AFF',
          green:   '#30D158',
          red:     '#FF453A',
          orange:  '#FF9F0A',
          yellow:  '#FFD60A',
          purple:  '#BF5AF2',
          teal:    '#5AC8FA',
          indigo:  '#5E5CE6',
        },
        glass: {
          DEFAULT: 'rgba(255,255,255,0.04)',
          hover:   'rgba(255,255,255,0.07)',
          active:  'rgba(255,255,255,0.10)',
          border:  'rgba(255,255,255,0.08)',
          strong:  'rgba(255,255,255,0.13)',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'system-ui', 'sans-serif'],
        mono: ['"SF Mono"', '"Fira Code"', '"Fira Mono"', 'monospace'],
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '22px',
        '4xl': '28px',
      },
      backdropBlur: {
        xs: '4px',
        xl: '20px',
        '2xl': '32px',
      },
      boxShadow: {
        'glass':      '0 0 0 0.5px rgba(255,255,255,0.06) inset, 0 24px 48px rgba(0,0,0,0.5)',
        'glass-blue': '0 0 0 0.5px rgba(0,122,255,0.25) inset, 0 0 24px rgba(0,122,255,0.15)',
        'glow-blue':  '0 0 32px rgba(0,122,255,0.25)',
        'glow-green': '0 0 24px rgba(48,209,88,0.2)',
        'glow-red':   '0 0 24px rgba(255,69,58,0.2)',
      },
      animation: {
        'fade-in':    'fadeIn 0.2s ease',
        'slide-up':   'slideUp 0.3s cubic-bezier(0.16,1,0.3,1)',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
}
