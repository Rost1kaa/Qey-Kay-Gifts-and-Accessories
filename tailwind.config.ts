import type { Config } from "tailwindcss";

const config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["BPG Nino", "system-ui", "sans-serif"],
        serif: ["BPG Nino Mkhedruli", "Georgia", "serif"],
      },
    },
  },
} satisfies Config;

export default config;
