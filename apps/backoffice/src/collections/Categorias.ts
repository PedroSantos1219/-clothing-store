import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

// Categorias substituem o `select` hardcoded que existia em Produtos. Deixa
// o marketing criar/renomear/re-ordenar sem esperar por deploy. Suporta
// hierarquia opcional (campo `pai`) para agrupar cápsulas ou secções — a
// implementação frontend pode ignorar `pai` na primeira iteração e usá-lo
// só quando fizer sentido.
export const Categorias: CollectionConfig = {
  slug: 'categorias',
  labels: {
    singular: 'Categoria',
    plural: 'Categorias',
  },
  admin: {
    useAsTitle: 'nome',
    defaultColumns: ['nome', 'slug', 'ordem', 'publicado'],
    group: 'Catálogo',
    listSearchableFields: ['nome', 'slug'],
  },
  access: {
    // Público anónimo só vê as publicadas; admin autenticado vê tudo.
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
          admin: {
            width: '40%',
            description: 'URL amigável (só letras minúsculas e traços)',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'ordem',
          type: 'number',
          defaultValue: 0,
          admin: { width: '30%', description: 'Menor aparece primeiro na loja.' },
        },
        {
          name: 'publicado',
          type: 'checkbox',
          defaultValue: false,
          admin: { width: '70%', description: 'Se OFF, a categoria não aparece na loja.' },
        },
      ],
    },
    {
      name: 'descricao',
      type: 'textarea',
      admin: { description: 'Texto curto que aparece no topo da página da categoria.' },
    },
    {
      name: 'imagem_hero',
      type: 'upload',
      relationTo: 'imagens',
      admin: { description: 'Imagem opcional para o hero da página da categoria.' },
    },
    {
      name: 'pai',
      type: 'relationship',
      relationTo: 'categorias',
      admin: {
        description:
          'Opcional. Para agrupar categorias em secções (ex.: "T-shirts" dentro de "Roupa").',
      },
    },
  ],
  hooks: {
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
        return data;
      },
    ],
  },
};
