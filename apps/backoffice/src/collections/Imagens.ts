import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

export const Imagens: CollectionConfig = {
  slug: 'imagens',
  labels: { singular: 'Imagem', plural: 'Imagens' },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    imageSizes: [
      { name: 'thumb', width: 400, height: 533, position: 'centre' },
      { name: 'card', width: 800, height: 1066, position: 'centre' },
      { name: 'ficha', width: 1600, height: 2133, position: 'centre' },
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
    focalPoint: true,
    crop: true,
  },
  admin: {
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'produto'],
    group: 'Catálogo',
  },
  access: {
    // Admin autenticado vê tudo. Público anónimo só vê imagens de produtos publicados.
    read: ({ req }) => {
      if (req.user) return true;
      return { 'produto.publicado': { equals: true } };
    },
    create: requerPapel('marketing'),
    update: requerPapel('marketing'),
    delete: requerPapel('marketing'),
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: {
        description: 'Descreve a peça e a cor. Ex.: "T-shirt oversized preta, vista frontal".',
      },
    },
    { name: 'produto', type: 'relationship', relationTo: 'produtos' },
    { name: 'variante', type: 'relationship', relationTo: 'variantes' },
    { name: 'ordem', type: 'number', defaultValue: 0 },
  ],
};
