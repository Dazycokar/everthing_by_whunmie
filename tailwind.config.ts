import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        porcelain: "#F7F5F0",
        glaze: { DEFAULT: "#3D5548", dark: "#2F4338", soft: "#E8EEE8", sky: "#D5E0D7" },
        deep: "#242D27",
        marigold: { DEFAULT: "#B8945A", soft: "#F1EBDD" },
        ink: "#302F29",
        mute: "#77766F",
        line: "#E4E0D7",
        ok: { DEFAULT: "#52765B", soft: "#E5EEE5" },
        bad: { DEFAULT: "#A34E43", soft: "#F4E7E3" },
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans: ["'DM Sans'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        grout: "0 2px 0 0 rgba(36,45,39,0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
