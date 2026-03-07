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
        sans: ["BPG Nino", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "Arial"],
        serif: ["BPG Nino", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "Arial"],
      },
    },
  },
} satisfies Config;

export default config;
