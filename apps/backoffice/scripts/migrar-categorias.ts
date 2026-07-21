import { getPayload } from 'payload';
import config from '../payload.config';

// Cria as 8 categorias que antes eram valores hardcoded no `select` do
// Produtos.categoria e converte cada Produto para apontar via relationship
// ao doc correspondente. Idempotente — pode ser corrido várias vezes sem
// duplicar. Corre depois de o schema de Categorias estar aplicado (Payload
// SQLite faz push automático; Postgres exige `payload migrate` prévia).
//
// Correr:  pnpm --filter backoffice migrar-categorias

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

async function main() {
  const payload = await getPayload({ config });

  // 1. Garante que cada categoria existe (por slug).
  const mapa: Record<string, string | number> = {};
  for (const cat of CATEGORIAS_BASE) {
    const existentes = await payload.find({
      collection: 'categorias',
      where: { slug: { equals: cat.slug } },
      limit: 1,
    });
    if (existentes.docs.length > 0) {
      mapa[cat.nome] = existentes.docs[0]!.id;
      payload.logger.info(`Categoria ${cat.nome} já existe (id=${mapa[cat.nome]}).`);
    } else {
      const criada = await payload.create({
        collection: 'categorias',
        data: { nome: cat.nome, slug: cat.slug, ordem: cat.ordem, publicado: true },
      });
      mapa[cat.nome] = criada.id;
      payload.logger.info(`Categoria ${cat.nome} criada (id=${criada.id}).`);
    }
  }

  // 2. Converte produtos cujo campo categoria ainda é string.
  //    Depois do schema mudar para relationship, produtos antigos podem ter
  //    valor nulo ou string órfã. Só corremos update onde o valor lido não é
  //    um id numérico/uuid mas sim um dos nomes originais.
  const produtos = await payload.find({ collection: 'produtos', limit: 1000, depth: 0 });
  let convertidos = 0;
  for (const p of produtos.docs) {
    const valor = (p as { categoria: unknown }).categoria;
    if (typeof valor === 'string' && valor in mapa) {
      await payload.update({
        collection: 'produtos',
        id: p.id,
        // O `in mapa` acima garante presença; o `!` só satisfaz o
        // exactOptionalPropertyTypes do tsconfig.
        data: { categoria: mapa[valor]! as number },
      });
      convertidos += 1;
    }
  }
  payload.logger.info(`Produtos convertidos: ${convertidos}/${produtos.docs.length}.`);

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
