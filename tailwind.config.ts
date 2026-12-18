import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0a0b0d",
        surface: {
          DEFAULT: "#12151a",
          card: "#161a20",
          border: "#232830",
        },
        // CineLog red, taken from the logo. DEFAULT carries white text (5:1);
        // use "bright" for red text on the dark background.
        accent: {
          DEFAULT: "#e8323c",
          dim: "#b5222b",
          bright: "#ff4b55",
          muted: "#3b1216",
        },
        brand: "#ff3b45",
        muted: {
          DEFAULT: "#8b94a3",
          foreground: "#5c6472",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 4px 24px -8px rgba(0,0,0,0.5)",
        glow: "0 0 0 1px rgba(232,50,60,0.45), 0 0 24px -4px rgba(232,50,60,0.35)",
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.25rem",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.35s ease-out",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
