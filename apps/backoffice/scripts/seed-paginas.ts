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
  // Duas formas de definir o corpo. Ou passamos parágrafos simples (usado
  // pelo esqueleto dos legais), ou passamos um corpo lexical inteiro
  // (usado por /cookies para incluir a tabela de cookies conforme CNPD).
  paragrafos?: string[];
  corpo?: object;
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
    // Página com tabela conforme CNPD — não usa `paragrafos` simples.
    corpo: corpoCookies(),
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

// Nó de texto plano — usado dentro de parágrafos, cabeçalhos, células.
function no_texto(texto: string) {
  return {
    type: 'text',
    version: 1,
    format: 0,
    style: '',
    mode: 'normal' as const,
    detail: 0,
    text: texto,
  };
}

function no_paragrafo(texto: string) {
  return {
    type: 'paragraph',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: null as null | 'ltr' | 'rtl',
    textFormat: 0,
    textStyle: '',
    children: [no_texto(texto)],
  };
}

function no_heading(nivel: 'h2' | 'h3', texto: string) {
  return {
    type: 'heading',
    tag: nivel,
    version: 1,
    format: '' as const,
    indent: 0,
    direction: null as null | 'ltr' | 'rtl',
    children: [no_texto(texto)],
  };
}

function no_celula(texto: string, cabecalho = false) {
  return {
    type: 'tablecell',
    version: 1,
    headerState: cabecalho ? 1 : 0,
    colSpan: 1,
    rowSpan: 1,
    format: '' as const,
    indent: 0,
    direction: null as null | 'ltr' | 'rtl',
    children: [no_paragrafo(texto)],
  };
}

function no_linha(celulas: Array<{ texto: string; cabecalho?: boolean }>) {
  return {
    type: 'tablerow',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: null as null | 'ltr' | 'rtl',
    children: celulas.map((c) => no_celula(c.texto, c.cabecalho ?? false)),
  };
}

function no_tabela(linhas: Array<Array<{ texto: string; cabecalho?: boolean }>>) {
  return {
    type: 'table',
    version: 1,
    format: '' as const,
    indent: 0,
    direction: null as null | 'ltr' | 'rtl',
    children: linhas.map(no_linha),
  };
}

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
      children: paragrafos.map(no_paragrafo),
    },
  };
}

// Corpo dedicado da página /cookies — inclui a tabela conforme CNPD
// (nome, tipo, finalidade, duração) para cada cookie que a loja usa hoje.
// Actualizar aqui quando activar analytics ou pixel de anúncios.
function corpoCookies() {
  return {
    root: {
      type: 'root',
      version: 1,
      format: '' as const,
      indent: 0,
      direction: null as null | 'ltr' | 'rtl',
      children: [
        no_paragrafo(
          'Usamos apenas cookies essenciais ao funcionamento da loja e ao registo do teu consentimento. Não usamos cookies de análise, publicidade ou perfilagem — se o fizermos no futuro, esta página é actualizada e o banner volta a pedir consentimento antes de qualquer registo.',
        ),
        no_heading('h2', 'Cookies que utilizamos'),
        no_tabela([
          [
            { texto: 'Nome', cabecalho: true },
            { texto: 'Tipo', cabecalho: true },
            { texto: 'Finalidade', cabecalho: true },
            { texto: 'Duração', cabecalho: true },
          ],
          [
            { texto: 'consentimento' },
            { texto: 'Essencial' },
            { texto: 'Guardar a tua escolha no banner de cookies para não voltarmos a perguntar em cada página.' },
            { texto: '365 dias' },
          ],
          [
            { texto: 'carrinho-pendente' },
            { texto: 'Essencial' },
            { texto: 'Preservar os itens que colocaste no carrinho entre visitas antes de finalizares o checkout.' },
            { texto: '7 dias' },
          ],
        ]),
        no_heading('h2', 'Como controlar'),
        no_paragrafo(
          'Podes recusar cookies não essenciais no banner que aparece na primeira visita. Também podes bloquear ou apagar cookies nas definições do teu navegador (Chrome, Firefox, Safari, Edge têm essa opção em Privacidade & Segurança). Se recusares, a loja continua a funcionar — só perdemos o carrinho entre visitas.',
        ),
        no_heading('h2', 'Alterações'),
        no_paragrafo(
          'Sempre que actualizamos esta tabela (por exemplo, se activarmos análise anónima), a data em baixo muda e o banner volta a aparecer.',
        ),
      ],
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
        // Cast obrigatório: o Semente.corpo é `object` livre porque cada
        // página constrói o lexical de forma distinta; o Payload tipa como
        // rich text estrito. Confiamos que o schema saído dos helpers no_*
        // corresponde ao que Payload aceita.
        corpo: (p.corpo ?? corpoLexical(p.paragrafos ?? [])) as never,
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
