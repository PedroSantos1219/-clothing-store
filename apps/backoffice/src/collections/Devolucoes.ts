import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

const ESTADOS = [
  { label: 'Pedida', value: 'pedida' },
  { label: 'Aprovada', value: 'aprovada' },
  { label: 'Recebida', value: 'recebida' },
  { label: 'Reembolsada', value: 'reembolsada' },
  { label: 'Recusada', value: 'recusada' },
];

export const Devolucoes: CollectionConfig = {
  slug: 'devolucoes',
  labels: { singular: 'Devolução', plural: 'Devoluções' },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['encomenda', 'estado', 'motivo', 'valor_reembolso_cent', 'criado_em'],
    group: 'Vendas',
  },
  access: {
    read: requerPapel('operacoes', 'contabilidade', 'owner'),
    create: requerPapel('operacoes', 'owner'),
    update: requerPapel('operacoes', 'owner'),
    delete: () => false,
  },
  fields: [
    { name: 'encomenda', type: 'relationship', relationTo: 'encomendas', required: true },
    { name: 'estado', type: 'select', options: ESTADOS, defaultValue: 'pedida', required: true },
    {
      name: 'motivo',
      type: 'select',
      required: true,
      options: [
        'Tamanho incorrecto', 'Cor diferente do esperado', 'Qualidade abaixo do esperado',
        'Peça errada', 'Peça com defeito', 'Não gostei', 'Chegou tarde', 'Outro',
      ],
    },
    { name: 'notas_cliente', type: 'textarea' },
    { name: 'notas_internas', type: 'textarea' },
    { name: 'valor_reembolso_cent', type: 'number', min: 0 },
    {
      type: 'collapsible',
      label: 'Integrações',
      fields: [
        { name: 'stripe_refund_id', type: 'text', admin: { readOnly: true } },
        { name: 'moloni_credit_note_id', type: 'text', admin: { readOnly: true } },
      ],
    },
  ],
};
