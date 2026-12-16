
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eff6f1",
          100: "#dcebe0",
          500: "#27804f",
          600: "#1c693f",
          700: "#175334",
          900: "#123b28",
        },
        accent: {
          500: "#f59e0b",
          600: "#d97706",
        },
      },
    },
  },
  plugins: [],
}
