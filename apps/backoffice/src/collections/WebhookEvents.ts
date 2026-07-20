import type { CollectionConfig } from 'payload';
import { apenasOwner } from '../access/porPapel';

export const WebhookEvents: CollectionConfig = {
  slug: 'webhook-events',
  labels: { singular: 'Evento webhook', plural: 'Eventos webhook' },
  admin: {
    useAsTitle: 'event_id',
    defaultColumns: ['provedor', 'event_type', 'event_id', 'processado_em', 'erro'],
    group: 'Sistema',
    hidden: ({ user }) => (user as { papel?: string })?.papel !== 'owner',
  },
  access: {
    create: () => false,
    read: apenasOwner,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: 'provedor',
      type: 'select',
      required: true,
      options: ['stripe', 'moloni', 'transportadora'],
    },
    { name: 'event_id', type: 'text', required: true },
    { name: 'event_type', type: 'text', required: true },
    { name: 'payload', type: 'json', required: true },
    { name: 'processado_em', type: 'date' },
    { name: 'erro', type: 'text' },
  ],
  indexes: [
    { fields: ['provedor', 'event_id'], unique: true },
    { fields: ['processado_em'] },
  ],
};
