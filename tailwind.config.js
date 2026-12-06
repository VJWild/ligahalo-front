/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        league: {
          black: '#0a0a0a',
          dark: '#0f172a',
          neon: '#00e5ff', // Azul Neón Tecnológico Halo
        }
      },
      fontFamily: {
        montserrat: ['Montserrat', 'sans-serif'],
        poppins: ['Poppins', 'sans-serif'],
      },
      boxShadow: {
        'neon-blue': '0 0 15px rgba(0, 229, 255, 0.6)', // Resplandor azul
        'neon-dark': '0 0 15px rgba(15, 23, 42, 0.8)',
        'glass': '0 4px 30px rgba(0, 0, 0, 0.1)',
      }
    },
  },
  plugins: [],
}