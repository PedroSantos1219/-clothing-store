import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

export const Clientes: CollectionConfig = {
  slug: 'clientes',
  labels: { singular: 'Cliente', plural: 'Clientes' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'nome', 'telefone', 'criado_em'],
    group: 'Vendas',
    listSearchableFields: ['email', 'nome', 'nif'],
  },
  access: {
    read: requerPapel('operacoes', 'contabilidade', 'owner'),
    create: () => false,
    update: requerPapel('operacoes', 'owner'),
    delete: requerPapel('owner'),
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'nome', type: 'text' },
    { name: 'telefone', type: 'text' },
    { name: 'nif', type: 'text' },
    {
      name: 'aceitou_marketing',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Consentimento RGPD para email marketing.' },
    },
    { name: 'aceitou_marketing_em', type: 'date', admin: { readOnly: true } },
  ],
};
