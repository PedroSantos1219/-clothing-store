import { buildConfig } from 'payload';
import { postgresAdapter } from '@payloadcms/db-postgres';
import { sqliteAdapter } from '@payloadcms/db-sqlite';
import {
  lexicalEditor,
  EXPERIMENTAL_TableFeature,
} from '@payloadcms/richtext-lexical';
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Admins } from './src/collections/Admins';
import { Categorias } from './src/collections/Categorias';
import { Paginas } from './src/collections/Paginas';
import { Produtos } from './src/collections/Produtos';
import { Variantes } from './src/collections/Variantes';
import { Encomendas } from './src/collections/Encomendas';
import { Clientes } from './src/collections/Clientes';
import { Devolucoes } from './src/collections/Devolucoes';
import { WebhookEvents } from './src/collections/WebhookEvents';
import { Imagens } from './src/collections/Imagens';
import { SiteConfig } from './src/globals/SiteConfig';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Sem DATABASE_URL corre em SQLite (dev local sem Docker).
// Com DATABASE_URL corre em Postgres (produção Supabase/Railway).
const db = process.env.DATABASE_URL
  ? postgresAdapter({
      pool: { connectionString: process.env.DATABASE_URL },
      migrationDir: path.resolve(dirname, 'src/migrations'),
    })
  : sqliteAdapter({
      client: { url: `file:${path.resolve(dirname, 'dev.db')}` },
      migrationDir: path.resolve(dirname, 'src/migrations-sqlite'),
    });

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
    Categorias,
    Paginas,
    Produtos,
    Variantes,
    Imagens,
    Encomendas,
    Clientes,
    Devolucoes,
    WebhookEvents,
  ],
  globals: [SiteConfig],
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures,
      // Tabelas são necessárias para a página /cookies renderizar a lista
      // de cookies conforme CNPD (nome, tipo, finalidade, duração). O
      // feature ainda está experimental no Payload 3.86 mas gera nodes
      // estáveis (table/tablerow/tablecell) — o parser Astro em
      // apps/loja/src/lib/lexical.ts trata destes tipos.
      EXPERIMENTAL_TableFeature(),
    ],
  }),
  sharp,
  secret: process.env.PAYLOAD_SECRET ?? (() => { throw new Error('PAYLOAD_SECRET em falta'); })(),
  typescript: {
    outputFile: path.resolve(dirname, 'src/payload-types.ts'),
  },
  db,
  cors: [
    process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  ].filter(Boolean),
  csrf: [
    process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  ].filter(Boolean),
});
