/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#ecfdf5",
          100: "#d1fae5",
          600: "#0f766e",
          700: "#0e6f57",
          800: "#065f46",
        },
      },
    },
  },
  plugins: [],
};
