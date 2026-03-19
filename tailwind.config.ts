import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 10px 30px -15px rgba(0,0,0,0.2)"
      }
    }
  },
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}"
  ]
};

export default config;

