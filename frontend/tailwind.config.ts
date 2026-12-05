import type { Config } from "tailwindcss"

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#254B3B", dark: "#1B3A2D", light: "#E5EAE1" },
        accent: { DEFAULT: "#DC2626", dark: "#991B1B", light: "#FEE2E2" },
        success: "#2D6A4F",
        warning: "#B45309",
        surface: "#F6F2E9",
        foreground: "#17211D",
        border: "#DDD6CA",
        ink: "#17211D",
        canvas: "#F6F2E9",
        botanical: "#E5EAE1",
        moss: "#6F7A68",
        forest: {
          DEFAULT: "#254B3B",
          strong: "#1B3A2D",
          bright: "#2F5A47",
          deep: "#142C22",
          soft: "#E5EAE1",
        },
        bronze: {
          DEFAULT: "#8A5B22",
          dark: "#6B451A",
          soft: "#F3E7D3",
        },
        myyellow: "#EFE51D",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-handlee)", "var(--font-inter)", "system-ui", "sans-serif"],
        accent: ["var(--font-handlee)", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      borderRadius: {
        sm: "10px",
        button: "12px",
        card: "16px",
        xl: "20px",
        pill: "9999px",
      },
    },
  },
  plugins: [],
}

export default config
