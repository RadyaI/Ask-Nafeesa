module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#FFF2F6",
          100: "#FFE4ED",
          200: "#FCC9DC",
          300: "#F79EC0",
          400: "#EE6D9F",
          500: "#DA417D",
          600: "#B8285A",
          700: "#951F49",
          800: "#7A1D40",
          900: "#671C39",
        },
        sakura: {
          50: "#FFF9FB",
          100: "#FFF0F5",
          200: "#FFE0EB",
          300: "#FFC2D8",
          400: "#F598B9",
        },
        surface: "#FFFFFF",
        canvas: "#FFF9FB",
        ink: "#2D1E24",
        muted: "#7E6B73",
        line: "#F2DCE4",
      },
    },
  },
  plugins: [],
};