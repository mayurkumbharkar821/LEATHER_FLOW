import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0908",
        charcoal: {
          DEFAULT: "#14110F",
          soft: "#1A1613",
          elevated: "#1F1A16",
        },
        cognac: {
          DEFAULT: "#C88A4B",
          light: "#E0A96D",
          muted: "#9A6736",
          deep: "#5C3A1E",
        },
        bone: "#F5F0EB",
        sand: {
          DEFAULT: "#A69B92",
          dim: "#7D736A",
        },
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "monospace"],
      },
      borderColor: {
        stitched: "rgba(212, 163, 115, 0.16)",
        "stitched-strong": "rgba(224, 169, 109, 0.34)",
      },
      backgroundImage: {
        "cognac-radial":
          "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(200, 138, 75, 0.16), transparent 70%)",
        "cognac-side":
          "radial-gradient(circle at 80% 35%, rgba(200, 138, 75, 0.14), transparent 55%)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        scanline: {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "20%": { opacity: "0.9" },
          "80%": { opacity: "0.9" },
          "100%": { transform: "translateY(420%)", opacity: "0" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        marquee: "marquee 34s linear infinite",
        scanline: "scanline 3.4s ease-in-out infinite",
        shimmer: "shimmer 2.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
