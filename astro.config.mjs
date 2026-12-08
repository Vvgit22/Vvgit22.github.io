// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import { SITE_URL } from './src/config.ts';

export default defineConfig({
  site: SITE_URL,
  integrations: [
    react(),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname;
        return (
          path !== '/request/' &&
          !path.startsWith('/portfolio-office') &&
          !path.startsWith('/polaron/results')
        );
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
