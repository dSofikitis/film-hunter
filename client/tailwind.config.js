import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export default {
  content: [path.join(here, 'index.html'), path.join(here, 'src/**/*.{js,jsx}')],
  theme: {
    extend: {
      colors: {

        ink: {
          950: '#0a0a0f',
          900: '#0f0f16',
          850: '#15151f',
          800: '#1b1b27',
          700: '#262635',
          600: '#34344a',
        },
        gold: {
          400: '#f5c451',
          500: '#e6b34a',
        },
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
