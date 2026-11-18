import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { sky: "#EAF6FF", ink: "#26324B", pink: "#FF7FA8", mint: "#7ED9B8", sun: "#FFD66B" },
      fontFamily: { display: ["var(--font-display)", "sans-serif"], body: ["var(--font-body)", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
