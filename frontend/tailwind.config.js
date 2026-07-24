/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ink/sand are used as text-ink / bg-sand across the whole app, so refining
        // their values here upgrades every existing screen's text and background
        // color without touching individual component files.
        ink: '#151B26', // premium near-black charcoal (was a dark teal)
        sand: '#F5F7FA', // cool light gray backdrop (was a warm cream)

        // Secondary — water/depth. Unchanged, already used extensively.
        teal: {
          50: '#EAF5F4', 100: '#CFE9E6', 200: '#A2D3CD', 300: '#6FB8B0',
          400: '#3F9C92', 500: '#1F7A72', 600: '#166159', 700: '#124E48',
          800: '#0F3E3A', 900: '#0B2E2B',
        },
        // Warning / earth accent. Unchanged.
        clay: {
          50: '#FBF2E9', 100: '#F5DFC3', 200: '#EBC290', 300: '#DFA25C',
          400: '#D08935', 500: '#B36E22', 600: '#8F571B', 700: '#6E4315',
        },

        // Primary — deep, authoritative blue for premium/enterprise surfaces
        // (landing page, nav, primary CTAs). Named "navy" to avoid clashing
        // with Tailwind's built-in, brighter `blue-*` scale.
        navy: {
          50: '#EEF3FB', 100: '#D6E3F5', 200: '#AEC8EB', 300: '#7FA7DC',
          400: '#4C81C8', 500: '#2A5FA8', 600: '#1F4A87', 700: '#193A6B',
          800: '#152E52', 900: '#101F38',
        },

        // Fine-grained light-gray scale for layered "surface on surface" cards,
        // used by new premium components. (emerald/green/amber/red come from
        // Tailwind's own default palette, still available since colors uses `extend`.)
        surface: {
          50: '#FAFBFC', 100: '#F5F7FA', 200: '#EAEDF1', 300: '#DDE2E8',
          400: '#C2C9D2', 500: '#9AA4B2',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16, 31, 56, 0.04), 0 1px 3px rgba(16, 31, 56, 0.06)',
        card: '0 1px 2px rgba(16, 31, 56, 0.04), 0 4px 12px rgba(16, 31, 56, 0.06)',
        'card-hover': '0 4px 8px rgba(16, 31, 56, 0.06), 0 12px 24px rgba(16, 31, 56, 0.10)',
        popover: '0 8px 16px rgba(16, 31, 56, 0.08), 0 2px 6px rgba(16, 31, 56, 0.06)',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        fadeInUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        slideInRight: { '0%': { opacity: 0, transform: 'translateX(12px)' }, '100%': { opacity: 1, transform: 'translateX(0)' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        scaleIn: { '0%': { opacity: 0, transform: 'scale(0.96)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease-out both',
        'fade-in-up': 'fadeInUp 0.45s ease-out both',
        'slide-in-right': 'slideInRight 0.3s ease-out both',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        'scale-in': 'scaleIn 0.18s ease-out both',
      },
    },
  },
  plugins: [],
};
