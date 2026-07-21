import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { getPayload } from 'payload';

import config from '../payload.config';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const pastaImagens = path.resolve(dirname, 'imagens-exemplo');

type MedidasCm = {
  peito?: number;
  cintura?: number;
  anca?: number;
  comprimento?: number;
  manga?: number;
};

// 1 cor por produto — coerente com a abordagem Everlane; multi-cor viria com selector
// explícito no futuro. A cor está fixada no nome, e a ficha só selecciona tamanho.
type ProdutoExemplo = {
  slug: string;
  nome: string;
  categoria: 'T-shirts' | 'Camisas' | 'Sweatshirts' | 'Casacos' | 'Calças' | 'Saias' | 'Vestidos' | 'Acessórios';
  preco_cent: number;
  descricao: string;
  descricao_composicao: string;
  descricao_medidas: string;
  cor: string;
  tamanhos: Array<'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'Único'>;
  medidas_por_tamanho: Record<string, MedidasCm>;
  prefixo_imagem: string;
};

const PRODUTOS: ProdutoExemplo[] = [
  {
    slug: 't-shirt-oversized-preta',
    nome: 'T-shirt oversized preta',
    categoria: 'T-shirts',
    preco_cent: 3900,
    descricao:
      'Corte largo, ombros descaídos, gola reforçada. Feita para vestir por cima sem apertar.',
    descricao_composicao: '100% algodão biológico, 240 g/m². Lavar do avesso a 30°C.',
    descricao_medidas:
      'S — Peito 54, Comprimento 68. M — Peito 57, Comprimento 70. L — Peito 60, Comprimento 72.',
    cor: 'Preto',
    tamanhos: ['S', 'M', 'L'],
    medidas_por_tamanho: {
      S: { peito: 54, comprimento: 68 },
      M: { peito: 57, comprimento: 70 },
      L: { peito: 60, comprimento: 72 },
    },
    prefixo_imagem: 'tshirt',
  },
  {
    slug: 'camisa-linho-cru',
    nome: 'Camisa linho cru',
    categoria: 'Camisas',
    preco_cent: 6500,
    descricao:
      'Linho lavado, colarinho macio, um único bolso ao peito. Amarrota como toda a boa camisa de linho.',
    descricao_composicao: '100% linho europeu. Lavar a 30°C, secar à sombra.',
    descricao_medidas:
      'S — Peito 52, Manga 62, Comprimento 72. M — Peito 55, Manga 64, Comprimento 74. L — Peito 58, Manga 66, Comprimento 76.',
    cor: 'Cru',
    tamanhos: ['S', 'M', 'L'],
    medidas_por_tamanho: {
      S: { peito: 52, manga: 62, comprimento: 72 },
      M: { peito: 55, manga: 64, comprimento: 74 },
      L: { peito: 58, manga: 66, comprimento: 76 },
    },
    prefixo_imagem: 'camisa',
  },
  {
    slug: 'sweatshirt-crop-natural',
    nome: 'Sweatshirt crop natural',
    categoria: 'Sweatshirts',
    preco_cent: 5500,
    descricao:
      'Comprimento à cintura, mangas largas, punhos e barra em canelado. Interior escovado.',
    descricao_composicao: '80% algodão, 20% poliéster reciclado. Lavar a 30°C.',
    descricao_medidas:
      'S — Peito 50, Comprimento 46. M — Peito 53, Comprimento 48. L — Peito 56, Comprimento 50.',
    cor: 'Natural',
    tamanhos: ['S', 'M', 'L'],
    medidas_por_tamanho: {
      S: { peito: 50, comprimento: 46 },
      M: { peito: 53, comprimento: 48 },
      L: { peito: 56, comprimento: 50 },
    },
    prefixo_imagem: 'sweat',
  },
  {
    slug: 'calcas-cargo-cinza',
    nome: 'Calças cargo cinza',
    categoria: 'Calças',
    preco_cent: 8900,
    descricao:
      'Sarja pesada, cintura descaída, bolsos laterais amplos. Corte largo mas com boa queda.',
    descricao_composicao: '98% algodão, 2% elastano. Lavar a 30°C, sem lixívia.',
    descricao_medidas:
      'S — Cintura 74, Anca 98, Comprimento 104. M — Cintura 78, Anca 102, Comprimento 106. L — Cintura 82, Anca 106, Comprimento 108.',
    cor: 'Cinza',
    tamanhos: ['S', 'M', 'L'],
    medidas_por_tamanho: {
      S: { cintura: 74, anca: 98, comprimento: 104 },
      M: { cintura: 78, anca: 102, comprimento: 106 },
      L: { cintura: 82, anca: 106, comprimento: 108 },
    },
    prefixo_imagem: 'calcas',
  },
  {
    slug: 'vestido-slip-preto',
    nome: 'Vestido slip preto',
    categoria: 'Vestidos',
    preco_cent: 7500,
    descricao:
      'Alças finas ajustáveis, cós enviesado, comprimento midi. Cai como seda deve cair.',
    descricao_composicao: '100% cupro. Lavar à mão em água fria.',
    descricao_medidas:
      'S — Peito 44, Cintura 40, Comprimento 118. M — Peito 46, Cintura 42, Comprimento 120. L — Peito 48, Cintura 44, Comprimento 122.',
    cor: 'Preto',
    tamanhos: ['S', 'M', 'L'],
    medidas_por_tamanho: {
      S: { peito: 44, cintura: 40, comprimento: 118 },
      M: { peito: 46, cintura: 42, comprimento: 120 },
      L: { peito: 48, cintura: 44, comprimento: 122 },
    },
    prefixo_imagem: 'vestido',
  },
];

async function garantirImagem(prefixo: string, indice: number): Promise<string> {
  await fs.mkdir(pastaImagens, { recursive: true });
  const nome = `${prefixo}-${String(indice).padStart(2, '0')}.jpg`;
  const destino = path.join(pastaImagens, nome);

  try {
    await fs.access(destino);
    return destino;
  } catch {
    // continua e gera
  }

  // Gradiente cinza numerado, 1800x2400 (>ficha size 1600x2133 para permitir
  // geração de todas as variantes por sharp sem upscale).
  const cinzaClaro = 210 - indice * 20;
  const cinzaEscuro = cinzaClaro - 40;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1800" height="2400">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="rgb(${cinzaClaro},${cinzaClaro},${cinzaClaro})"/>
          <stop offset="100%" stop-color="rgb(${cinzaEscuro},${cinzaEscuro},${cinzaEscuro})"/>
        </linearGradient>
      </defs>
      <rect width="1800" height="2400" fill="url(#g)"/>
      <text x="900" y="1230" font-family="Georgia, serif" font-size="330"
            fill="rgba(255,255,255,0.6)" text-anchor="middle">${prefixo}</text>
      <text x="900" y="1500" font-family="Georgia, serif" font-size="210"
            fill="rgba(255,255,255,0.4)" text-anchor="middle">${indice}</text>
    </svg>
  `.trim();

  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(destino);
  return destino;
}

// Mapa nome-de-categoria → id do doc em `Categorias`. Preenchido no arranque
// do seed para depois cada produto referenciar o id em vez da string antiga.
const CATEGORIAS_BASE = [
  { nome: 'T-shirts', slug: 't-shirts', ordem: 10 },
  { nome: 'Camisas', slug: 'camisas', ordem: 20 },
  { nome: 'Sweatshirts', slug: 'sweatshirts', ordem: 30 },
  { nome: 'Casacos', slug: 'casacos', ordem: 40 },
  { nome: 'Calças', slug: 'calcas', ordem: 50 },
  { nome: 'Saias', slug: 'saias', ordem: 60 },
  { nome: 'Vestidos', slug: 'vestidos', ordem: 70 },
  { nome: 'Acessórios', slug: 'acessorios', ordem: 80 },
] as const;

async function garantirCategorias(
  payload: Awaited<ReturnType<typeof getPayload>>,
): Promise<Record<string, string | number>> {
  const mapa: Record<string, string | number> = {};
  for (const cat of CATEGORIAS_BASE) {
    const existentes = await payload.find({
      collection: 'categorias',
      where: { slug: { equals: cat.slug } },
      limit: 1,
    });
    if (existentes.docs.length > 0) {
      mapa[cat.nome] = existentes.docs[0]!.id;
    } else {
      const criada = await payload.create({
        collection: 'categorias',
        data: { nome: cat.nome, slug: cat.slug, ordem: cat.ordem, publicado: true },
      });
      mapa[cat.nome] = criada.id;
    }
  }
  return mapa;
}

async function seed(): Promise<void> {
  const payload = await getPayload({ config });

  // Aplicar migrations antes de qualquer create, para garantir o schema em dia.
  // Em SQLite sem migrations criadas o adapter faz push automático; em Postgres
  // esta chamada aplica pendentes de src/migrations.
  try {
    await payload.db.migrate();
  } catch (erro) {
    payload.logger.warn(`migrate falhou (pode ser normal em SQLite sem migrations): ${(erro as Error).message}`);
  }

  const categorias = await garantirCategorias(payload);

  for (const p of PRODUTOS) {
    const existentes = await payload.find({
      collection: 'produtos',
      where: { slug: { equals: p.slug } },
      limit: 1,
    });

    let produtoId: string | number;
    if (existentes.docs.length > 0) {
      produtoId = existentes.docs[0]!.id;
      payload.logger.info(`Produto ${p.slug} já existe (id=${produtoId}), a saltar criação.`);
    } else {
      const criado = await payload.create({
        collection: 'produtos',
        data: {
          nome: p.nome,
          slug: p.slug,
          categoria: categorias[p.categoria]! as number,
          preco_cent: p.preco_cent,
          descricao: p.descricao,
          descricao_composicao: p.descricao_composicao,
          descricao_medidas: p.descricao_medidas,
          publicado: true,
        },
      });
      produtoId = criado.id;
      payload.logger.info(`Produto ${p.slug} criado (id=${produtoId}).`);
    }

    // Remover variantes deste produto cuja cor não seja a canónica.
    // Necessário quando o seed antigo (multi-cor) já correu neste dev.db.
    const variantesForaDoEsquema = await payload.find({
      collection: 'variantes',
      where: {
        and: [
          { produto: { equals: produtoId } },
          { cor: { not_equals: p.cor } },
        ],
      },
      limit: 100,
    });
    for (const v of variantesForaDoEsquema.docs) {
      await payload.delete({ collection: 'variantes', id: v.id });
    }

    for (const tamanho of p.tamanhos) {
      const sku = `${p.prefixo_imagem}-${p.cor.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${tamanho.toLowerCase()}`;

      const jaExiste = await payload.find({
        collection: 'variantes',
        where: { sku: { equals: sku } },
        limit: 1,
      });

      if (jaExiste.docs.length > 0) {
        continue;
      }

      await payload.create({
        collection: 'variantes',
        data: {
          produto: produtoId,
          tamanho,
          cor: p.cor,
          sku,
          stock: 8,
          medidas_cm: p.medidas_por_tamanho[tamanho] ?? {},
        },
      });
    }

    for (let i = 1; i <= 3; i++) {
      const alt = `${p.nome}, vista ${i}`;

      const jaExiste = await payload.find({
        collection: 'imagens',
        where: {
          and: [
            { produto: { equals: produtoId } },
            { alt: { equals: alt } },
          ],
        },
        limit: 1,
      });

      if (jaExiste.docs.length > 0) {
        continue;
      }

      const caminho = await garantirImagem(p.prefixo_imagem, i);
      const bytes = await fs.readFile(caminho);

      await payload.create({
        collection: 'imagens',
        data: {
          alt,
          produto: produtoId,
          ordem: i,
        },
        file: {
          data: bytes,
          mimetype: 'image/jpeg',
          name: path.basename(caminho),
          size: bytes.length,
        },
      });
    }
  }

  payload.logger.info('Seed concluído.');
  process.exit(0);
}

seed().catch((erro) => {
  console.error('Seed falhou:', erro);
  process.exit(1);
});
