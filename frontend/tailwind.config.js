/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        asphalt: {
          950: '#14161B',
          900: '#1C1F26',
          800: '#262A33',
          700: '#343945',
        },
        paper: '#F6F5F1',
        signal: {
          DEFAULT: '#F2B705',
          dark: '#C99200',
        },
        route: {
          green: '#2F7A4F',
          red: '#C0432F',
        },
        slate: {
          450: '#6B7280',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
