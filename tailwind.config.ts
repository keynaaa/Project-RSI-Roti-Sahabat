import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6B2868', // Deep Purple - warna utama (judul, tombol utama, menu aktif)
          hover: '#571F54',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#25D366', // WhatsApp Green - tombol WhatsApp & status sukses
          hover: '#1EBE5D',
          foreground: '#FFFFFF',
        },
        tertiary: {
          DEFAULT: '#F1E5F5', // Lavender muda - kartu, banner, border
          dark: '#E2CEEA',
          foreground: '#2D1832',
        },
        neutral: {
          DEFAULT: '#2D1832', // Teks gelap & inverted buttons
          muted: '#6E5D73',
          light: '#F8F4F9',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      fontFamily: {
        sans: ['var(--font-plus-jakarta)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
