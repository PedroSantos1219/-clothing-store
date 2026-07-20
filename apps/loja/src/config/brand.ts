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

// Uma string vazia em env é tratada como "não configurado" — assim
// vale a pena ter PUBLIC_SOCIAL_INSTAGRAM="" no .env.example sem que o
// componente SocialLinks renderize um botão que não vai a lado nenhum.
function opt(valor: string | undefined): string | undefined {
  const limpo = valor?.trim();
  return limpo && limpo.length > 0 ? limpo : undefined;
}

export const brand = {
  name: env.PUBLIC_SITE_NAME ?? '<NOME_DA_MARCA>',
  slogan: opt(env.PUBLIC_SITE_SLOGAN),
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

  // Redes sociais — cada campo é opcional. O componente SocialLinks só
  // renderiza os que tiverem URL válido, portanto uma marca sem TikTok
  // simplesmente deixa PUBLIC_SOCIAL_TIKTOK vazio.
  social: {
    instagram: opt(env.PUBLIC_SOCIAL_INSTAGRAM),
    tiktok: opt(env.PUBLIC_SOCIAL_TIKTOK),
    youtube: opt(env.PUBLIC_SOCIAL_YOUTUBE),
    facebook: opt(env.PUBLIC_SOCIAL_FACEBOOK),
  },
} as const;

export type Brand = typeof brand;
