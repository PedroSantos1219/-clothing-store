import type { CollectionConfig } from 'payload';
import { apenasOwner } from '../access/porPapel';

export const Admins: CollectionConfig = {
  slug: 'admin-users',
  labels: {
    singular: 'Admin',
    plural: 'Admins',
  },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: {
      sameSite: 'Strict',
      secure: process.env.NODE_ENV === 'production',
    },
    useAPIKey: false,
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'papel', 'activo', 'ultimo_login'],
    group: 'Sistema',
  },
  access: {
    create: apenasOwner,
    read: apenasOwner,
    update: apenasOwner,
    delete: apenasOwner,
  },
  fields: [
    {
      name: 'papel',
      type: 'select',
      required: true,
      options: [
        { label: 'Dono (acesso total)', value: 'owner' },
        { label: 'Operações (pedidos, stock)', value: 'operacoes' },
        { label: 'Marketing (produtos, colecções)', value: 'marketing' },
        { label: 'Contabilidade (relatórios, SAF-T)', value: 'contabilidade' },
      ],
    },
    {
      name: 'activo',
      type: 'checkbox',
      defaultValue: true,
      required: true,
    },
    {
      name: 'ultimo_login',
      type: 'date',
      admin: { readOnly: true },
    },
  ],
  hooks: {
    afterLogin: [
      async ({ req, user }) => {
        await req.payload.update({
          collection: 'admin-users',
          id: user.id,
          data: { ultimo_login: new Date().toISOString() },
        });
      },
    ],
  },
};
