import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        pitch: {
          950: "#07130f",
          900: "#0b1f18",
          800: "#123528",
          500: "#10b981",
        },
      },
    },
  },
  plugins: [],
};
export default config;
