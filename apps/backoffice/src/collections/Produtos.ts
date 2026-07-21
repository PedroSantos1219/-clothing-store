import type { CollectionConfig } from 'payload';
import { requerPapel, requerPapelField } from '../access/porPapel';

export const Produtos: CollectionConfig = {
  slug: 'produtos',
  labels: {
    singular: 'Produto',
    plural: 'Produtos',
  },
  admin: {
    useAsTitle: 'nome',
    defaultColumns: ['nome', 'categoria', 'preco_cent', 'publicado', 'stock_total'],
    group: 'Catálogo',
    listSearchableFields: ['nome', 'slug'],
  },
  access: {
    // Admin autenticado vê tudo. Público anónimo só vê o que está publicado.
    read: ({ req }) => {
      if (req.user) return true;
      return { publicado: { equals: true } };
    },
    create: requerPapel('marketing'),
    update: requerPapel('marketing'),
    delete: requerPapel('marketing'),
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'nome', type: 'text', required: true, admin: { width: '60%' } },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          admin: { width: '40%', description: 'URL amigável (só letras minúsculas e traços)' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'categoria',
          type: 'relationship',
          relationTo: 'categorias',
          required: true,
          hasMany: false,
          admin: {
            width: '50%',
            description:
              'Categoria à qual este produto pertence. Cria em Catálogo > Categorias.',
          },
        },
        {
          name: 'coleccao',
          type: 'text',
          admin: { width: '50%', description: 'Ex.: SS26, Cápsula 001' },
        },
      ],
    },
    {
      name: 'descricao',
      type: 'textarea',
      admin: { description: 'Descrição honesta, sem clichés de moda.' },
    },
    {
      name: 'descricao_composicao',
      type: 'textarea',
      label: 'Composição e cuidados',
      admin: { description: 'Ex.: 100% algodão biológico. Lavar a 30°C.' },
    },
    {
      name: 'descricao_medidas',
      type: 'textarea',
      label: 'Medidas reais (cm)',
      admin: {
        description: 'Medidas reais por tamanho. Ex.: M — Peito 52, Cintura 48, Comprimento 68',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'preco_cent',
          type: 'number',
          required: true,
          min: 0,
          label: 'Preço (cêntimos)',
          admin: { width: '33%', description: 'Ex.: 3900 = 39,00 €' },
        },
        {
          name: 'custo_cent',
          type: 'number',
          min: 0,
          label: 'Custo (cêntimos)',
          admin: {
            width: '33%',
            description: 'Custo real (produção + acessórios). Usado para margem.',
          },
          access: {
            read: requerPapelField('owner', 'contabilidade'),
            create: requerPapelField('owner', 'contabilidade'),
            update: requerPapelField('owner', 'contabilidade'),
          },
        },
        {
          name: 'margem_liquida',
          type: 'ui',
          admin: {
            width: '34%',
            components: { Cell: '/src/fields/MargemLiquidaCell' },
          },
        },
      ],
    },
    {
      name: 'publicado',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Se OFF, o produto não aparece na loja.' },
    },
    {
      name: 'stock_total',
      type: 'ui',
      admin: {
        components: { Cell: '/src/fields/StockTotalCell' },
      },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.slug) {
          data.slug = String(data.slug)
            .toLowerCase()
            .normalize('NFD').replace(/\p{Diacritic}/gu, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        }
        return data;
      },
    ],
  },
};
