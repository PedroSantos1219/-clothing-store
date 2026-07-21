import { getPayload } from 'payload';
import config from '../payload.config';

// Cria as páginas base do site em CMS. Cada página tem um corpo mínimo em
// lexical — o owner refina o texto no admin depois. Idempotente: só cria as
// que ainda não existem, não sobrescreve conteúdo editado.
//
// Correr:  pnpm --filter backoffice seed-paginas

type Semente = {
  slug: string;
  titulo: string;
  meta_descricao: string;
  paragrafos: string[];
};

const PAGINAS: readonly Semente[] = [
  {
    slug: 'sobre',
    titulo: 'Sobre',
    meta_descricao:
      'Quem somos, o que fazemos e porque começámos a fazer roupa em Portugal.',
    paragrafos: [
      'Começámos com uma frustração simples: comprar uma t-shirt lisa em Portugal não devia obrigar-nos a escolher entre uma marca sem alma e outra que custa o dobro pelo mesmo tecido.',
      'Fomos ver quem confecciona a sério cá, fizemos as primeiras dezenas em pequena escala e vendemos entre amigos. As respostas foram melhores do que pensámos. Continuamos a fazer poucas peças, com quem já conhecemos há anos.',
    ],
  },
  {
    slug: 'privacidade',
    titulo: 'Política de privacidade',
    meta_descricao:
      'Como recolhemos, usamos e protegemos os teus dados pessoais.',
    paragrafos: [
      'Responsável pelo tratamento, dados recolhidos, base legal, direitos do titular, contactos, retenção e partilha. Este texto é um esqueleto — o owner escreve o conteúdo final no admin, com apoio jurídico se necessário.',
    ],
  },
  {
    slug: 'termos',
    titulo: 'Termos e condições',
    meta_descricao: 'Condições gerais de venda, garantias, resolução de litígios.',
    paragrafos: [
      'Vendedor, encomendas, preços e pagamento, direito de livre resolução (14 dias), garantia legal, resolução de litígios. Esqueleto para o owner refinar no admin.',
    ],
  },
  {
    slug: 'cookies',
    titulo: 'Política de cookies',
    meta_descricao:
      'Que cookies usamos, para que servem, quanto tempo duram e como recusar.',
    paragrafos: [
      'Tabela com nome, tipo, finalidade e duração de cada cookie. Instruções para desactivar no browser e no banner de consentimento. Esqueleto para o owner refinar no admin.',
    ],
  },
  {
    slug: 'devolucoes',
    titulo: 'Devoluções',
    meta_descricao:
      'Como devolver uma peça, prazos, custos e o que não aceitamos.',
    paragrafos: [
      'Prazo de 14 dias, condições da peça, processo passo-a-passo, custo do envio de retorno, prazos de reembolso. Esqueleto para o owner refinar no admin.',
    ],
  },
  {
    slug: 'envios',
    titulo: 'Envios',
    meta_descricao: 'Portugal, UE, custos e prazos de entrega.',
    paragrafos: [
      'Zonas cobertas, transportadora, custo por peso ou valor mínimo para grátis, prazos estimados, seguimento de encomenda. Esqueleto para o owner refinar no admin.',
    ],
  },
  {
    slug: 'impacto',
    titulo: 'Impacto',
    meta_descricao: 'Onde revertemos parte do que ganhamos e como podes ver.',
    paragrafos: [
      'Compromisso público sobre percentagem do lucro revertida (ou volume, ou peças) para causas concretas. Métricas verificáveis, projectos apoiados, relatório anual. Esqueleto para o owner escrever o conteúdo real quando os números existirem.',
    ],
  },
];

// Constrói um objecto lexical mínimo com parágrafos de texto plano.
// A estrutura segue o que @payloadcms/richtext-lexical espera.
function corpoLexical(paragrafos: string[]) {
  return {
    root: {
      type: 'root',
      version: 1,
      format: '' as const,
      indent: 0,
      direction: null as null | 'ltr' | 'rtl',
      children: paragrafos.map((texto) => ({
        type: 'paragraph',
        version: 1,
        format: '' as const,
        indent: 0,
        direction: null as null | 'ltr' | 'rtl',
        textFormat: 0,
        textStyle: '',
        children: [
          {
            type: 'text',
            version: 1,
            format: 0,
            style: '',
            mode: 'normal' as const,
            detail: 0,
            text: texto,
          },
        ],
      })),
    },
  };
}

async function main() {
  const payload = await getPayload({ config });

  for (const p of PAGINAS) {
    const existentes = await payload.find({
      collection: 'paginas',
      where: { slug: { equals: p.slug } },
      limit: 1,
    });
    if (existentes.docs.length > 0) {
      payload.logger.info(`Página ${p.slug} já existe (id=${existentes.docs[0]!.id}).`);
      continue;
    }
    const criada = await payload.create({
      collection: 'paginas',
      data: {
        titulo: p.titulo,
        slug: p.slug,
        meta_descricao: p.meta_descricao,
        corpo: corpoLexical(p.paragrafos),
        publicado: true,
      },
    });
    payload.logger.info(`Página ${p.slug} criada (id=${criada.id}).`);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
