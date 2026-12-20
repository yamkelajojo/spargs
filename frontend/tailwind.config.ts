import type { Config } from "tailwindcss"

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#00468B", dark: "#002B5C", light: "#DDEAF6" },
        accent: { DEFAULT: "#F37021", dark: "#C4510F", light: "#FFE3D2" },
        midnight: "#002B5C",
        orange: "#F37021",
        highlight: "#FF8538",
        success: "#0D9488",
        warning: "#B45309",
        error: "#DC2626",
        surface: "#F8FAFC",
        powder: "#EDF4FB",
        paleBlue: "#DDEAF6",
        mist: "#A8C5DF",
        foreground: "#0A1628",
        border: "#DDEAF6",
        ink: "#0A1628",
        canvas: "#F8FAFC",
        botanical: "#DDEAF6",
        moss: "#A8C5DF",
        forest: {
          DEFAULT: "#00468B",
          strong: "#002B5C",
          bright: "#1E5FA8",
          deep: "#002B5C",
          soft: "#DDEAF6",
        },
        bronze: {
          DEFAULT: "#F37021",
          dark: "#C4510F",
          soft: "#FFE3D2",
        },
        myyellow: "#FF8538",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-inter)", "system-ui", "sans-serif"],
        accent: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-inter)", "system-ui", "sans-serif"],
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
