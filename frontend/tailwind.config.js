// Couleurs définies dans src/theme.css, pour suivre le thème clair ou sombre
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (name, steps) =>
  Object.fromEntries(steps.map((step) => [step, token(`${name}-${step}`)]));

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page:    token('page'),
        surface: token('surface'),
        accent:  { DEFAULT: token('accent'), hover: token('accent-hover'), active: token('accent-active') },
        danger:  { DEFAULT: token('danger'), hover: token('danger-hover') },
        gray:    scale('gray', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        primary: scale('primary', [50, 100, 200, 500, 600, 700]),
        blue:    scale('blue', [50, 100, 600, 700]),
        red:     scale('red', [50, 100, 200, 400, 500, 600, 700]),
        amber:   scale('amber', [50, 200, 500, 600, 700, 800, 900]),
        green:   scale('green', [50, 500, 600, 700]),
        purple:  scale('purple', [50, 600]),
        cyan:    scale('cyan', [50, 600]),
      },
      borderColor: {
        DEFAULT: 'var(--border)',
        line:    'var(--border)',
        card:    'var(--border-card)',
        control: 'var(--border-control)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-xl)',
      },
      ringOffsetColor: { DEFAULT: 'rgb(var(--surface))' },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
