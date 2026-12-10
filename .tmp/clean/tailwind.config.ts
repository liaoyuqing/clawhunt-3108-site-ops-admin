import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          900: "#0f1b2d",
          800: "#17253b",
          700: "#243449",
        },
        brand: {
          50: "#eef4ff",
          100: "#dbe7ff",
          500: "#3163d6",
          600: "#2752c0",
          700: "#1f429c",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 27, 45, 0.06), 0 8px 24px -18px rgba(15, 27, 45, 0.35)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "PingFang SC", "Microsoft YaHei", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
