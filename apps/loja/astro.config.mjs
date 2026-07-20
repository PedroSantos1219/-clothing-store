import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

// Astro config corre em Node antes do build TypeScript, por isso não podemos
// importar apps/loja/src/config/brand.ts — replicamos os fallbacks aqui.
const site = process.env.PUBLIC_SITE_URL ?? 'https://marca.pt';
const domain = process.env.PUBLIC_SITE_DOMAIN ?? 'marca.pt';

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
    domains: [`images.${domain}`],
    remotePatterns: [{ protocol: 'https' }],
  },
  vite: {
    ssr: {
      external: ['stripe'],
    },
  },
  security: {
    checkOrigin: true,
  },
});
