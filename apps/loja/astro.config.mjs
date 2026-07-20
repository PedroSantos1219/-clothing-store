import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

const site = process.env.PUBLIC_SITE_URL ?? 'https://loja.marca.pt';

export default defineConfig({
  site,
  output: 'server',
  adapter: cloudflare({
    imageService: 'cloudflare',
    platformProxy: { enabled: true },
  }),
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-PT' } },
      filter: (page) => !page.includes('/admin') && !page.includes('/api/'),
    }),
  ],
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'viewport',
  },
  image: {
    domains: ['images.marca.pt'],
    remotePatterns: [{ protocol: 'https' }],
  },
  vite: {
    ssr: {
      external: ['stripe'],
    },
    build: {
      cssMinify: 'lightningcss',
    },
  },
  security: {
    checkOrigin: true,
  },
});
