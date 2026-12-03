/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#2547C8',
          hover: '#1B3AA8',
          active: '#142C86',
          dark: '#0C1733',
        },
        page: '#F7F8FB',
        surface: '#FFFFFF',
        secbg: '#EFF2F8',
        bodytext: '#101A30',
        sectext: '#4B5670',
        line: '#D9DFEA',
        lineinput: '#7C879C',
        ai: {
          DEFAULT: '#4F46C8',
          tint: '#F1F0FD',
        },
        verify: {
          DEFAULT: '#0A7274',
          tint: '#E3F4F4',
        },
        status: {
          success: '#12703F',
          successtint: '#E7F5EC',
          warning: '#9A5B00',
          warningtint: '#FFF4DE',
          error: '#B42318',
          errortint: '#FDECEA',
          infotint: '#E9EEFC',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 1px 3px rgba(12, 23, 51, 0.05)',
        'card': '0 2px 8px rgba(12, 23, 51, 0.06)',
        'elevated': '0 8px 24px rgba(12, 23, 51, 0.09)',
      }
    },
  },
  plugins: [],
}
