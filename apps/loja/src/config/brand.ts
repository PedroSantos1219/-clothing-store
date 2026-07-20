// Fonte única de configuração de marca.
//
// Todos os componentes, layouts, páginas legais e helpers lêem daqui em vez
// de ir directamente a `import.meta.env.*`. Assim garantimos:
//   1. Uma tabela única de placeholders (fallbacks só num sítio).
//   2. Tipagem forte — perde-se um campo, o TypeScript falha o build.
//   3. Substituição de marca sem tocar em código: basta preencher .env
//      (ou .env.local, que fica git-ignored para overrides pessoais).
//
// Se um valor cair no fallback (ex. "<NIF>") o site continua a funcionar mas
// mostra explicitamente que falta configuração — sinal alto para não abrir
// ao público sem preencher .env.

const env = import.meta.env;

export const brand = {
  name: env.PUBLIC_SITE_NAME ?? '<NOME_DA_MARCA>',
  siteUrl: env.PUBLIC_SITE_URL ?? 'https://marca.pt',
  domain: env.PUBLIC_SITE_DOMAIN ?? 'marca.pt',

  emails: {
    encomendas: env.PUBLIC_EMAIL_ENCOMENDAS ?? 'encomendas@marca.pt',
    privacidade: env.PUBLIC_EMAIL_PRIVACIDADE ?? 'privacidade@marca.pt',
  },

  legal: {
    denominacao: env.PUBLIC_LEGAL_DENOMINACAO ?? '<denominação social>',
    nif: env.PUBLIC_LEGAL_NIF ?? '<NIF>',
    morada: env.PUBLIC_LEGAL_MORADA ?? '<morada fiscal completa>',
  },
} as const;

export type Brand = typeof brand;
