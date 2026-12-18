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
        accent: {
          DEFAULT: "#22c98d",
          dim: "#1a9a6c",
          bright: "#3ee6a8",
          muted: "#123a2c",
        },
        muted: {
          DEFAULT: "#8b94a3",
          foreground: "#5c6472",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 4px 24px -8px rgba(0,0,0,0.5)",
        glow: "0 0 0 1px rgba(34,201,141,0.4), 0 0 24px -4px rgba(34,201,141,0.35)",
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
