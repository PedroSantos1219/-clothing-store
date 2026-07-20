import { buildConfig } from 'payload';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Admins } from './src/collections/Admins';
import { Produtos } from './src/collections/Produtos';
import { Variantes } from './src/collections/Variantes';
import { Encomendas } from './src/collections/Encomendas';
import { Clientes } from './src/collections/Clientes';
import { Devolucoes } from './src/collections/Devolucoes';
import { WebhookEvents } from './src/collections/WebhookEvents';
import { Imagens } from './src/collections/Imagens';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  admin: {
    user: Admins.slug,
    meta: {
      title: 'Backoffice — Loja',
      description: 'Gestão da loja de roupa',
    },
    components: {
      views: {
        MesaDoDia: {
          Component: '/src/views/MesaDoDia',
          path: '/mesa-do-dia',
        },
      },
    },
    livePreview: { url: process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321' },
  },
  collections: [
    Admins,
    Produtos,
    Variantes,
    Imagens,
    Encomendas,
    Clientes,
    Devolucoes,
    WebhookEvents,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET ?? (() => { throw new Error('PAYLOAD_SECRET em falta'); })(),
  typescript: {
    outputFile: path.resolve(dirname, 'src/payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL ?? (() => { throw new Error('DATABASE_URL em falta'); })(),
    },
    migrationDir: path.resolve(dirname, 'src/migrations'),
  }),
  cors: [
    process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  ].filter(Boolean),
  csrf: [
    process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  ].filter(Boolean),
  rateLimit: { max: 500, window: 15 * 60 * 1000 },
});
