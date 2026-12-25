export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    fontFamily: { display: ['"Bricolage Grotesque"', 'sans-serif'], sans: ['"Source Sans 3"', 'system-ui', 'sans-serif'] },
    colors: { ink: '#14213D', paper: '#F3F6FA', done: '#0F8F6F', due: '#C98A04', late: '#C2410C', line: '#D5DDE8' },
    keyframes: {
      pop: { '0%': { transform: 'scale(.4)', opacity: 0 }, '60%': { transform: 'scale(1.15)' }, '100%': { transform: 'scale(1)', opacity: 1 } },
      draw: { to: { strokeDashoffset: 0 } },
      rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
    },
    animation: { pop: 'pop .45s ease-out both', draw: 'draw .5s .15s ease-out forwards', rise: 'rise .35s ease-out both' },
  } },
  plugins: [],
};
