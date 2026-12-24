/** @type {import('tailwindcss').Config} */
export default {
	darkMode: 'class',
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			fontFamily: {
				heading: ['Satoshi', 'sans-serif'],
				body: ['Satoshi', 'sans-serif'],
				satoshi: ['Satoshi', 'sans-serif']
			},
			colors: {
				foreground: 'rgb(var(--foreground) / <alpha-value>)',
				background: 'rgb(var(--background) / <alpha-value>)',
				border: 'rgb(var(--border) / <alpha-value>)',
				muted: 'rgb(var(--text-muted) / <alpha-value>)'
			}
		}
	},
	plugins: []
};
