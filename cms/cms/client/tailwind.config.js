/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    fontSize: {
      xs: ['12px', { lineHeight: '1.4' }],
      sm: ['14px', { lineHeight: '1.4' }],
      base: ['16px', { lineHeight: '1.5' }],
      lg: ['18px', { lineHeight: '1.5' }],
      xl: ['20px', { lineHeight: '1.4' }],
      '2xl': ['24px', { lineHeight: '1.4' }],
      '3xl': ['30px', { lineHeight: '1.3' }],
      '4xl': ['36px', { lineHeight: '1.3' }],
      '5xl': ['48px', { lineHeight: '1.2' }],
      '6xl': ['60px', { lineHeight: '1.1' }],
    },
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'k-base': ['28px', { lineHeight: '1.5' }],
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: 0, transform: 'translateY(6px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 0.3s ease-out',
      },
      colors: {
        primary: '#fac639',
        'primary-light': '#ffda7b', // Lighter for gradients
        'primary-dark': '#e0ac1a',  // Darker for gradients
      },
    },
  },
  plugins: [],
};