/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./popup.html",
    "./src/popup/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#2A7EFB",
        "primary-hover": "#1a6de6",
        "primary-light": "rgba(42,126,251,0.10)",
        "primary-border": "rgba(42,126,251,0.25)",
      },
      fontFamily: {
        sans: ["Poppins", "system-ui", "sans-serif"],
      },
      width: {
        popup: "380px",
      },
      minHeight: {
        popup: "500px",
      },
      animation: {
        "pulse-dot": "pulseDot 1.5s ease-in-out infinite",
      },
      keyframes: {
        pulseDot: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
      },
    },
  },
  plugins: [],
};

