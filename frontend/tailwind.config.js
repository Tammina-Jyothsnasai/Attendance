/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        calibo: {
          navy: '#172F87',
          deep: '#0F2167',
          blue: '#1E40AF',
          teal: '#14B8C4',
          cyan: '#0EA5B7',
          surface: '#F4F7FC',
        },
      },
    },
  },
  plugins: [],
};
