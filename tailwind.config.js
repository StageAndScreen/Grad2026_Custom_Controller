/** @type {import('tailwindcss').Config} */

const colors = require("tailwindcss/colors");

module.exports = {
	content: ["./src/client/**/*.{ejs,html,ts}", "./node_modules/flowbite/**/*.js", "./src/services/**/*.ts"],
	darkMode: "class",
	theme: {
		colors: {
			transparent: "transparent",
			current: "currentColor",
			primary: {
				100: "#b1c9f4",
				200: "#6392e9",
				300: "#1e5fd4",
				350: "#1e52b3",
				400: "#133c86",
				450: "#0c2c66",
				500: "#081938",
				600: "#06142d",
				700: "#050f22",
				800: "#030a16",
				900: "#02050b"
			},
			secondary: {
				100: "#d0d0d0",
				200: "#a2a2a2",
				300: "#737373",
				400: "#454545",
				450: "#292929",
				500: "#161616",
				600: "#121212",
				700: "#0d0d0d",
				800: "#090909",
				900: "#040404"
			},
			tertiary: {
				100: "#e0e0e0",
				200: "#c1c1c1",
				300: "#a1a1a1",
				400: "#828282",
				500: "#636363",
				600: "#4f4f4f",
				700: "#3b3b3b",
				800: "#282828",
				900: "#141414"
			},

			// clear: "#F1F1F1",
			// "mostly-clear": "#E2E2E2",
			// "partly-cloudy": "#C6C6C6",
			// overcast: "#ABABAB",
			// fog: "#A4ACBA",
			// "rime-fog": "#8891A4",
			// "light-drizzle": "#3DECEB",
			// "moderate-drizzle": "#0CCECE",
			// "dense-drizzle": "#0AB1B1",
			// "light-rain": "#9BCCFD",
			// "moderate-rain": "#51B4FF",
			// "heavy-rain": "#029AE8",
			// "light-rain": "#BFC3FA",
			// "moderate-rain": "#9CA7FA",
			// "heavy-rain": "#748BF8",
			// "light-freezing-drizzle": "#D3BFE8",
			// "dense-freezing-drizzle": "#A780D4",
			// "light-freezing-rain": "#CAC1EE",
			// "heavy-freezing-rain": "#9486E1",
			// "slight-snowfall": "#F9B1D8",
			// "moderate-snowfall": "#F983C7",
			// "heavy-snowfall": "#F748B7",
			// snowflake: "#E7B6EE",
			// "slight-snowfall": "#E7B6EE",
			// "heavy-snowfall": "#CD68E0",
			// thunderstorm: "#525F7A",
			// "thunderstorm-with-hail": "#3D475C",
			// "thunderstorm-with-hail": "#2A3140",

			slate: colors.slate,
			gray: colors.gray,
			zinc: colors.zinc,
			neutral: colors.neutral,
			stone: colors.stone,
			red: colors.red,
			orange: colors.orange,
			amber: colors.amber,
			yellow: colors.yellow,
			lime: colors.lime,
			green: colors.green,
			emerald: colors.emerald,
			teal: colors.teal,
			cyan: colors.cyan,
			sky: colors.sky,
			blue: colors.blue,
			indigo: colors.indigo,
			violet: colors.violet,
			purple: colors.purple,
			fuchsia: colors.fuchsia,
			pink: colors.pink,
			rose: colors.rose
		},
		fontFamily: {
			sans: ["Graphik", "sans-serif"],
			serif: ["Lusitana", "Georgia", "serif"]
		},
		extend: {
			letterSpacing: {
				password: "0.4em"
			},
			spacing: {
				"8xl": "96rem",
				"9xl": "128rem"
			},
			borderRadius: {
				"4xl": "2rem"
			},
			transition: {
				position: "top left right bottom"
			}
		}
	},
	plugins: [require("@tailwindcss/forms"), require("flowbite/plugin")]
};
