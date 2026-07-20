import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

const TAMANHOS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Único'];

export const Variantes: CollectionConfig = {
  slug: 'variantes',
  labels: { singular: 'Variante', plural: 'Variantes' },
  admin: {
    useAsTitle: 'sku',
    defaultColumns: ['sku', 'produto', 'tamanho', 'cor', 'stock'],
    group: 'Catálogo',
  },
  access: {
    // Admin autenticado vê tudo. Público anónimo só vê variantes de produtos publicados.
    read: ({ req }) => {
      if (req.user) return true;
      return { 'produto.publicado': { equals: true } };
    },
    create: requerPapel('marketing', 'operacoes'),
    update: requerPapel('marketing', 'operacoes'),
    delete: requerPapel('marketing'),
  },
  fields: [
    { name: 'produto', type: 'relationship', relationTo: 'produtos', required: true },
    { name: 'tamanho', type: 'select', required: true, options: TAMANHOS },
    { name: 'cor', type: 'text', required: true },
    { name: 'sku', type: 'text', required: true, unique: true },
    { name: 'codigo_barras', type: 'text' },
    { name: 'stock', type: 'number', required: true, min: 0, defaultValue: 0 },
    { name: 'peso_gramas', type: 'number', min: 0 },
    {
      name: 'medidas_cm',
      type: 'group',
      fields: [
        { name: 'peito', type: 'number' },
        { name: 'cintura', type: 'number' },
        { name: 'anca', type: 'number' },
        { name: 'comprimento', type: 'number' },
        { name: 'manga', type: 'number' },
      ],
    },
  ],
};
