import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        custom: {
          parchment: "#FDFBF7",
          cream: "#F4F1E9",
          forest: "#1F3F2F",
          gold: "#C9A66B",
          charcoal: "#2A2A2A",
          muted: "#6B6B5C",
          sage: "#A3B1A6",
          white: "#FFFFFF",
        },
      },
    },
  },
  plugins: [],
};
export default config;
