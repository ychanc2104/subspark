import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './data/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── Stitch "Curated Canvas" design system ─────────────────────────────
        'primary':                    'rgb(var(--primary) / <alpha-value>)',
        'primary-container':          'rgb(var(--primary-container) / <alpha-value>)',
        'on-primary':                 'rgb(var(--on-primary) / <alpha-value>)',
        'on-primary-container':       'rgb(var(--on-primary-container) / <alpha-value>)',
        'primary-fixed':              'rgb(var(--primary-fixed) / <alpha-value>)',
        'primary-fixed-dim':          'rgb(var(--primary-fixed-dim) / <alpha-value>)',

        'secondary':                  'rgb(var(--secondary) / <alpha-value>)',
        'secondary-container':        'rgb(var(--secondary-container) / <alpha-value>)',
        'on-secondary':               'rgb(var(--on-secondary) / <alpha-value>)',
        'on-secondary-container':     'rgb(var(--on-secondary-container) / <alpha-value>)',
        'secondary-fixed':            'rgb(var(--secondary-fixed) / <alpha-value>)',

        'tertiary':                   'rgb(var(--tertiary) / <alpha-value>)',
        'tertiary-container':         'rgb(var(--tertiary-container) / <alpha-value>)',
        'on-tertiary':                'rgb(var(--on-tertiary) / <alpha-value>)',
        'on-tertiary-container':      'rgb(var(--on-tertiary-container) / <alpha-value>)',

        'surface':                    'rgb(var(--surface) / <alpha-value>)',
        'surface-bright':             'rgb(var(--surface-bright) / <alpha-value>)',
        'surface-dim':                'rgb(var(--surface-dim) / <alpha-value>)',
        'surface-container-lowest':   'rgb(var(--surface-container-lowest) / <alpha-value>)',
        'surface-container-low':      'rgb(var(--surface-container-low) / <alpha-value>)',
        'surface-container':          'rgb(var(--surface-container) / <alpha-value>)',
        'surface-container-high':     'rgb(var(--surface-container-high) / <alpha-value>)',
        'surface-container-highest':  'rgb(var(--surface-container-highest) / <alpha-value>)',
        'surface-variant':            'rgb(var(--surface-variant) / <alpha-value>)',
        'surface-tint':               'rgb(var(--surface-tint) / <alpha-value>)',
        'inverse-surface':            'rgb(var(--inverse-surface) / <alpha-value>)',
        'inverse-on-surface':         'rgb(var(--inverse-on-surface) / <alpha-value>)',
        'inverse-primary':            'rgb(var(--inverse-primary) / <alpha-value>)',

        'on-surface':                 'rgb(var(--on-surface) / <alpha-value>)',
        'on-surface-variant':         'rgb(var(--on-surface-variant) / <alpha-value>)',
        'on-background':              'rgb(var(--on-background) / <alpha-value>)',
        'background':                 'rgb(var(--background) / <alpha-value>)',

        'outline':                    'rgb(var(--outline) / <alpha-value>)',
        'outline-variant':            'rgb(var(--outline-variant) / <alpha-value>)',

        'error':                      'rgb(var(--error) / <alpha-value>)',
        'error-container':            'rgb(var(--error-container) / <alpha-value>)',
        'on-error':                   'rgb(var(--on-error) / <alpha-value>)',
        'on-error-container':         'rgb(var(--on-error-container) / <alpha-value>)',
      },
      fontFamily: {
        sans:     ['Be Vietnam Pro', 'system-ui', 'sans-serif'],
        headline: ['Be Vietnam Pro', 'system-ui', 'sans-serif'],
        body:     ['Be Vietnam Pro', 'system-ui', 'sans-serif'],
        label:    ['Be Vietnam Pro', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg:      '0.5rem',
        xl:      '0.75rem',
        '2xl':   '1rem',
        full:    '9999px',
      },
      boxShadow: {
        card:      '0 8px 30px rgb(0 0 0 / 0.04)',
        'card-sm': '0 4px 20px rgb(0 0 0 / 0.03)',
        nav:       '0 4px 20px rgb(0 0 0 / 0.05)',
        input:     '0 -10px 30px rgb(0 0 0 / 0.02)',
      },
    },
  },
  plugins: [
    // scrollbar-none utility for hiding scrollbars on the snap-scroll feed
    function ({ addUtilities }: { addUtilities: (utilities: Record<string, Record<string, string>>) => void }) {
      addUtilities({
        '.scrollbar-none': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
        },
        '.scrollbar-none::-webkit-scrollbar': {
          display: 'none',
        },
      })
    },
  ],
}

export default config
