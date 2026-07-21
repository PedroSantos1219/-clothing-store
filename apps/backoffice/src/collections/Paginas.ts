import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

// Slugs que a loja usa em rotas próprias — se alguém tentar publicar uma
// página com estes slugs, o Astro serve a rota específica em vez do
// conteúdo CMS. Rejeitar no admin evita a confusão e o suporte.
const SLUGS_RESERVADOS = new Set([
  'loja',
  'produtos',
  'categoria',
  'carrinho',
  'checkout',
  'sucesso',
  'admin',
  'api',
]);

// Páginas CMS-managed — textos que precisam de edição regular (Sobre,
// termos, privacidade, cookies, devoluções, envios, impacto) sem exigir
// deploy. O owner escreve em rich text, o Astro renderiza via catch-all
// `/[slug].astro`.
export const Paginas: CollectionConfig = {
  slug: 'paginas',
  labels: {
    singular: 'Página',
    plural: 'Páginas',
  },
  admin: {
    useAsTitle: 'titulo',
    defaultColumns: ['titulo', 'slug', 'publicado', 'actualizado_em'],
    group: 'Conteúdo',
    listSearchableFields: ['titulo', 'slug'],
  },
  access: {
    read: ({ req }) => {
      if (req.user) return true;
      return { publicado: { equals: true } };
    },
    // Legais e Sobre são sensíveis — só o owner altera.
    create: requerPapel('owner'),
    update: requerPapel('owner'),
    delete: requerPapel('owner'),
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'titulo', type: 'text', required: true, admin: { width: '60%' } },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          admin: {
            width: '40%',
            description: 'URL amigável (só letras minúsculas e traços).',
          },
        },
      ],
    },
    {
      name: 'meta_descricao',
      type: 'textarea',
      admin: {
        description:
          'Texto curto (até ~160 caracteres) para o resultado do Google e partilhas.',
      },
    },
    {
      name: 'corpo',
      type: 'richText',
      admin: { description: 'Conteúdo principal da página.' },
    },
    {
      name: 'publicado',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Se OFF, a página não aparece na loja.' },
    },
    {
      name: 'actualizado_em',
      type: 'date',
      admin: {
        readOnly: true,
        description: 'Preenchido automaticamente no último save.',
      },
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.slug && SLUGS_RESERVADOS.has(String(data.slug).toLowerCase())) {
          throw new Error(
            `Slug "${data.slug}" está reservado para uma rota do sistema. Escolhe outro.`,
          );
        }
        return data;
      },
    ],
    beforeChange: [
      ({ data }) => {
        if (data.slug) {
          data.slug = String(data.slug)
            .toLowerCase()
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        }
        data.actualizado_em = new Date().toISOString();
        return data;
      },
    ],
  },
};
