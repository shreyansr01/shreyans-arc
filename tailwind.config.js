/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        dark: {
          bg: '#0e0e11',       // Deep premium dark gray
          card: '#16161a',     // Elevated card surface
          cardMuted: '#121215',// Recessed card surface
          border: '#26262d',   // Crisp card border
          highlight: '#24242c',// Hover state
          text: '#ededf0',     // Warm off-white (eliminates eye strain & halation)
          muted: '#94949f',    // Warm secondary zinc
          subtle: '#64646f',   // Warm tertiary subtle
        },
        brand: {
          primary: '#3b82f6',      // Accent blue
          primaryHover: '#2563eb', // Active blue
          secondary: '#6366f1',    // Indigo
          accent: '#10b981',       // Emerald
          accentMuted: '#064e3b',  // Muted emerald
          danger: '#ef4444',       
          warning: '#f59e0b',      
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      }
    }
  },
  plugins: [],
};
