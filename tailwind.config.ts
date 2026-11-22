import type { Config } from "tailwindcss";

// Design tokens come from design-system-terra.md (Terra Homes).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "#C8F26B", hover: "#B9E656", soft: "#EAF9C4" },
        ink: { DEFAULT: "#111111", soft: "#3A3A3A" },
        muted: "#7A7A7A",
        line: "#E6E6E6",
        surface: { DEFAULT: "#FFFFFF", alt: "#F6F6F6" },
        page: "#EFEFEF",
        star: "#F5B301",
        danger: "#E5484D",
      },
      borderRadius: { xl2: "32px", lg2: "24px", md2: "16px" },
      fontFamily: {
        sans: ['"Vazirmatn Variable"', '"Manrope Variable"', "system-ui", "sans-serif"],
        latin: ['"Manrope Variable"', '"Vazirmatn Variable"', "system-ui", "sans-serif"],
      },
      boxShadow: { float: "0 8px 30px rgba(0,0,0,.08)" },
      transitionTimingFunction: { out: "cubic-bezier(.2,.8,.2,1)" },
    },
  },
  plugins: [],
};
export default config;
