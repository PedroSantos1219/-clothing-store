import type { GlobalConfig } from 'payload';
import { requerPapel } from '../access/porPapel';

// Configuração editorial do site — coisas que MUDAM regularmente (avisos,
// destaques, banners) e não fazem sentido em .env. Identidade fiscal
// continua em .env / brand.ts porque errar NIF no admin é bug fiscal.
//
// O storefront lê este global via /api/globals/site-config (helper em
// apps/loja/src/lib/payload.ts). Cache curto em memória evita N+1 em
// listagens grandes.
export const SiteConfig: GlobalConfig = {
  slug: 'site-config',
  label: 'Configuração do site',
  admin: {
    group: 'Conteúdo',
    description:
      'Aviso de topo, hero da home, banners promocionais e mensagens de envios. Alterações só entram em produção depois de novo deploy da loja.',
  },
  access: {
    read: () => true,
    update: requerPapel('marketing'),
  },
  fields: [
    {
      name: 'aviso_topo',
      type: 'group',
      label: 'Aviso de topo',
      admin: {
        description: 'Barra fina no topo de todas as páginas.',
      },
      fields: [
        { name: 'activo', type: 'checkbox', defaultValue: false },
        { name: 'texto', type: 'text' },
        {
          name: 'cor_fundo',
          type: 'select',
          defaultValue: 'neutro',
          options: [
            { label: 'Neutro (cinza)', value: 'neutro' },
            { label: 'Atenção (âmbar)', value: 'atencao' },
            { label: 'Promo (verde)', value: 'promo' },
          ],
        },
        {
          name: 'link_opcional',
          type: 'text',
          admin: { description: 'URL absoluta ou caminho interno (ex.: /loja).' },
        },
      ],
    },
    {
      name: 'home',
      type: 'group',
      label: 'Home',
      fields: [
        { name: 'hero_titulo', type: 'text' },
        { name: 'hero_subtitulo', type: 'textarea' },
        { name: 'hero_cta_texto', type: 'text' },
        { name: 'hero_cta_link', type: 'text' },
        {
          name: 'destaques',
          type: 'relationship',
          relationTo: 'produtos',
          hasMany: true,
          maxRows: 4,
          admin: { description: 'Até 4 produtos em destaque na home.' },
        },
      ],
    },
    {
      name: 'banners_promocionais',
      type: 'array',
      label: 'Banners promocionais',
      admin: {
        description: 'Slides rotativos em zonas específicas da loja.',
      },
      fields: [
        { name: 'imagem', type: 'upload', relationTo: 'imagens' },
        { name: 'texto', type: 'text' },
        { name: 'link', type: 'text' },
        { name: 'activo', type: 'checkbox', defaultValue: true },
        {
          name: 'prioridade',
          type: 'number',
          defaultValue: 0,
          admin: { description: 'Menor aparece primeiro.' },
        },
      ],
    },
    {
      name: 'envios',
      type: 'group',
      label: 'Envios',
      fields: [
        {
          name: 'portes_gratis_a_partir_cent',
          type: 'number',
          admin: { description: 'Ex.: 5000 = portes grátis a partir de 50,00 €.' },
        },
        { name: 'prazo_texto', type: 'text', admin: { description: 'Ex.: 24-48 horas úteis.' } },
        {
          name: 'nota_devolucoes',
          type: 'text',
          admin: { description: 'Frase curta que aparece em ajuda/checkout.' },
        },
      ],
    },
  ],
};
