import { z } from 'zod';

const urlBase = import.meta.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000';

// Payload SQLite/Postgres devolve ids inteiros; normalizar para string simplifica templates.
const IdSchema = z.union([z.string(), z.number()]).transform(String);

const ImagemSchema = z.object({
  id: IdSchema,
  url: z.string().min(1),
  alt: z.string(),
});
type Imagem = z.infer<typeof ImagemSchema>;

const VarianteSchema = z.object({
  id: IdSchema,
  tamanho: z.string(),
  cor: z.string(),
  sku: z.string(),
  stock: z.number().int().nonnegative(),
});

const ProdutoBaseSchema = z.object({
  id: IdSchema,
  slug: z.string(),
  nome: z.string(),
  preco_cent: z.number().int().nonnegative(),
});

const ProdutoDetalheDbSchema = ProdutoBaseSchema.extend({
  descricao: z.string().nullable().optional(),
  descricao_composicao: z.string().nullable().optional(),
  descricao_medidas: z.string().nullable().optional(),
});

export type ProdutoResumo = z.infer<typeof ProdutoBaseSchema> & {
  imagem_principal: Imagem | null;
};

export type ProdutoDetalhe = z.infer<typeof ProdutoDetalheDbSchema> & {
  descricao: string | null;
  descricao_composicao: string | null;
  descricao_medidas: string | null;
  imagens: Imagem[];
  variantes: z.infer<typeof VarianteSchema>[];
};

function urlAbsoluta(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${urlBase}${url.startsWith('/') ? '' : '/'}${url}`;
}

function normalizarImagem(bruto: unknown): Imagem | null {
  const analise = ImagemSchema.safeParse(bruto);
  if (!analise.success) return null;
  return { ...analise.data, url: urlAbsoluta(analise.data.url) };
}

async function fetchJson(caminho: string): Promise<unknown> {
  const resposta = await fetch(`${urlBase}${caminho}`, {
    headers: { Accept: 'application/json' },
  });
  if (!resposta.ok) {
    throw new Error(`Payload API ${resposta.status}: ${caminho}`);
  }
  return resposta.json();
}

async function imagensDoProduto(produtoId: string, limite: number): Promise<Imagem[]> {
  const params = new URLSearchParams({
    'where[produto][equals]': produtoId,
    sort: 'ordem',
    limit: String(limite),
    depth: '0',
  });

  try {
    const dados = await fetchJson(`/api/imagens?${params}`);
    const lista = z.object({ docs: z.array(z.unknown()) }).parse(dados);
    return lista.docs
      .map(normalizarImagem)
      .filter((img): img is Imagem => img !== null);
  } catch {
    return [];
  }
}

async function variantesDoProduto(produtoId: string): Promise<z.infer<typeof VarianteSchema>[]> {
  const params = new URLSearchParams({
    'where[produto][equals]': produtoId,
    sort: 'tamanho',
    limit: '100',
    depth: '0',
  });

  try {
    const dados = await fetchJson(`/api/variantes?${params}`);
    const lista = z.object({ docs: z.array(VarianteSchema) }).safeParse(dados);
    return lista.success ? lista.data : [];
  } catch {
    return [];
  }
}

export async function listarProdutos(filtros?: { categoria?: string }): Promise<ProdutoResumo[]> {
  const params = new URLSearchParams({
    'where[publicado][equals]': 'true',
    depth: '0',
    limit: '100',
    sort: '-createdAt',
  });

  if (filtros?.categoria) {
    params.set('where[categoria][equals]', filtros.categoria);
  }

  let dados: unknown;
  try {
    dados = await fetchJson(`/api/produtos?${params}`);
  } catch (erro) {
    console.error('Falha a listar produtos:', erro);
    return [];
  }

  const lista = z.object({ docs: z.array(ProdutoBaseSchema) }).safeParse(dados);
  if (!lista.success) return [];

  return Promise.all(
    lista.data.docs.map(async (produto) => {
      const [primeira] = await imagensDoProduto(produto.id, 1);
      return { ...produto, imagem_principal: primeira ?? null };
    }),
  );
}

export async function obterProdutoPorSlug(slug: string): Promise<ProdutoDetalhe | null> {
  const params = new URLSearchParams({
    'where[slug][equals]': slug,
    'where[publicado][equals]': 'true',
    depth: '0',
    limit: '1',
  });

  let dados: unknown;
  try {
    dados = await fetchJson(`/api/produtos?${params}`);
  } catch {
    return null;
  }

  const lista = z.object({ docs: z.array(z.unknown()) }).safeParse(dados);
  if (!lista.success || lista.data.docs.length === 0) return null;

  const analise = ProdutoDetalheDbSchema.safeParse(lista.data.docs[0]);
  if (!analise.success) return null;
  const base = analise.data;

  const [imagens, variantes] = await Promise.all([
    imagensDoProduto(base.id, 20),
    variantesDoProduto(base.id),
  ]);

  return {
    ...base,
    descricao: base.descricao ?? null,
    descricao_composicao: base.descricao_composicao ?? null,
    descricao_medidas: base.descricao_medidas ?? null,
    imagens,
    variantes,
  };
}
