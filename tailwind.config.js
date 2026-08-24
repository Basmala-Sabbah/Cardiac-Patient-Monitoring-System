/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./pages/**/*.html", "./src/**/*.{js,html}"],

  darkMode: "class",

  theme: {
    extend: {
      colors: {
        // Brand ramp — "Emerald Prestige". Remapping `green` restyles every
        // existing markup/JS class without touching any logic.
        green: {
          50: "#f1f8f4",
          100: "#dcefe4",
          200: "#b7dfc9",
          300: "#86c8a8",
          400: "#34a382",
          500: "#12886a",
          600: "#0d7a5f",
          700: "#0a6650",
          800: "#075240",
          900: "#064e3b",
          950: "#04251d",
        },

        emerald: {
          50: "#f1f8f4",
          100: "#dcefe4",
          200: "#b7dfc9",
          300: "#86c8a8",
          400: "#34a382",
          500: "#12886a",
          600: "#0d7a5f",
          700: "#0a6650",
          800: "#075240",
          900: "#064e3b",
          950: "#04251d",
        },

        // Warm ink neutrals replacing the cool default slate.
        slate: {
          50: "#f8f6f0",
          100: "#f1eee4",
          200: "#e3dfd1",
          300: "#c9c5b4",
          400: "#9d9a8c",
          500: "#75736a",
          600: "#565853",
          700: "#333c39",
          800: "#1b2622",
          900: "#101a17",
          950: "#08110f",
        },

        // Gold accent from the palette.
        amber: {
          50: "#fdf9ec",
          100: "#f9f0d3",
          200: "#f0dfa6",
          300: "#e4cb77",
          400: "#d5b558",
          500: "#c9a84c",
          600: "#a8873a",
          700: "#82682d",
          800: "#5c4a21",
          900: "#3b2f15",
          950: "#1e180a",
        },

        gold: {
          light: "#f5f0e0",
          DEFAULT: "#c9a84c",
          dark: "#a8873a",
        },

        primary: {
          50: "#f1f8f4",
          100: "#dcefe4",
          200: "#b7dfc9",
          300: "#86c8a8",
          400: "#34a382",
          500: "#12886a",
          600: "#0d7a5f",
          700: "#0a6650",
          800: "#075240",
          900: "#064e3b",
        },

        light: {
          background: "#f8f6f0",
          surface: "#ffffff",
          card: "#ffffff",
          text: "#101a17",
          secondary: "#565853",
          muted: "#9d9a8c",
          border: "#e3dfd1",
        },

        dark: {
          background: "#08110f",
          surface: "#101a17",
          card: "#1b2622",
          text: "#f8f6f0",
          secondary: "#c9c5b4",
          muted: "#9d9a8c",
          border: "#333c39",
        },

        status: {
          stable: "#0d7a5f",
          followup: "#c9a84c",
          critical: "#c0392b",
          urgent: "#c0392b",
        },
      },

      fontFamily: {
        sans: ["Manrope", "IBM Plex Sans Arabic", "Cairo", "sans-serif"],
        display: ["Sora", "Tajawal", "Cairo", "sans-serif"],
      },

      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },

      boxShadow: {
        sm: "0 1px 2px 0 rgba(6, 78, 59, 0.06)",
        DEFAULT: "0 2px 10px -4px rgba(6, 78, 59, 0.14)",
        md: "0 8px 24px -12px rgba(6, 78, 59, 0.18)",
        lg: "0 18px 40px -20px rgba(6, 78, 59, 0.28)",
        xl: "0 30px 60px -30px rgba(6, 78, 59, 0.35)",
      },
    },
  },

  plugins: [],
};
