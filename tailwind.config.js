/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class', // Enable class-based dark mode
  theme: {
    extend: {
      colors: {
        // Custom color palette - earthy tones for agricultural marketplace
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e', // Main primary green
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        accent: {
          50: '#faf5f0',
          100: '#f5e8d9',
          200: '#e8d0b3',
          300: '#d4b088',
          400: '#c08a5c',
          500: '#a86f47', // Warm brown accent
          600: '#8b5a3c',
          700: '#6f4630',
          800: '#543525',
          900: '#3d281c',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
      fontSize: {
        'display': ['3rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }], // 48px
        'display-mobile': ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }], // 28px
      },
    },
  },
  plugins: [],
}

