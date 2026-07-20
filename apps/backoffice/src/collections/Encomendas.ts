import type { CollectionConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

const ESTADOS = [
  { label: 'Pendente', value: 'pendente' },
  { label: 'Paga', value: 'paga' },
  { label: 'Em preparação', value: 'em_preparacao' },
  { label: 'Expedida', value: 'expedida' },
  { label: 'Entregue', value: 'entregue' },
  { label: 'Cancelada', value: 'cancelada' },
  { label: 'Devolvida', value: 'devolvida' },
];

export const Encomendas: CollectionConfig = {
  slug: 'encomendas',
  labels: { singular: 'Encomenda', plural: 'Encomendas' },
  admin: {
    useAsTitle: 'numero_sequencial',
    defaultColumns: [
      'numero_sequencial',
      'cliente',
      'estado',
      'total_cent',
      'criado_em',
    ],
    group: 'Vendas',
    listSearchableFields: ['numero_sequencial', 'stripe_payment_intent_id'],
  },
  access: {
    read: requerPapel('operacoes', 'contabilidade', 'owner'),
    create: () => false,
    update: requerPapel('operacoes', 'owner'),
    delete: () => false,
  },
  fields: [
    { name: 'numero_sequencial', type: 'number', required: true, unique: true, admin: { readOnly: true } },
    { name: 'cliente', type: 'relationship', relationTo: 'clientes', required: true },
    { name: 'estado', type: 'select', required: true, options: ESTADOS, defaultValue: 'pendente' },
    {
      type: 'row',
      fields: [
        { name: 'subtotal_cent', type: 'number', required: true, admin: { width: '25%' } },
        { name: 'desconto_cent', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'envio_cent', type: 'number', defaultValue: 0, admin: { width: '25%' } },
        { name: 'iva_cent', type: 'number', required: true, admin: { width: '25%' } },
      ],
    },
    { name: 'total_cent', type: 'number', required: true },
    { name: 'nif_facturacao', type: 'text' },
    { name: 'notas_cliente', type: 'textarea', admin: { readOnly: true } },
    { name: 'notas_internas', type: 'textarea' },
    {
      type: 'collapsible',
      label: 'Integrações',
      fields: [
        { name: 'stripe_payment_intent_id', type: 'text', admin: { readOnly: true } },
        { name: 'moloni_document_id', type: 'text', admin: { readOnly: true } },
        { name: 'moloni_atcud', type: 'text', admin: { readOnly: true } },
        { name: 'tracking_transportadora', type: 'text' },
        { name: 'numero_tracking', type: 'text' },
      ],
    },
    {
      name: 'linhas',
      type: 'array',
      fields: [
        { name: 'variante', type: 'relationship', relationTo: 'variantes', required: true },
        { name: 'quantidade', type: 'number', required: true, min: 1 },
        { name: 'preco_unitario_cent', type: 'number', required: true, min: 0 },
      ],
    },
    { name: 'pago_em', type: 'date' },
    { name: 'expedido_em', type: 'date' },
    { name: 'entregue_em', type: 'date' },
  ],
};
