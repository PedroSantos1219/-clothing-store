import { z } from 'zod';

const urlBase = import.meta.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000';

// Ordem canónica dos tamanhos — usada para ordenar em memória, já que a API
// do Payload devolveria alfabeticamente (L, M, S) o que confunde o utilizador.
const ORDEM_TAMANHOS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Único'] as const;

// Payload SQLite/Postgres devolve ids inteiros; normalizar para string simplifica templates.
const IdSchema = z.union([z.string(), z.number()]).transform(String);

// Aceita apenas URLs http(s) absolutos ou caminhos relativos.
// Bloqueia javascript:, data:, file: e outros schemes perigosos.
const UrlImagemSchema = z
  .string()
  .regex(/^(https?:\/\/|\/)/, 'URL de imagem inválida');

// Payload devolve `{ url: null, ... }` quando o size ainda não foi gerado; tratamos
// como ausente e caímos para a `url` principal.
const SizeSchema = z
  .object({ url: z.union([UrlImagemSchema, z.null()]).optional() })
  .transform((v) => (v.url ? { url: v.url } : undefined));

const ImagemSizesSchema = z
  .object({
    thumb: SizeSchema.optional(),
    card: SizeSchema.optional(),
    ficha: SizeSchema.optional(),
  })
  .partial()
  .optional();

const ImagemSchema = z.object({
  id: IdSchema,
  url: UrlImagemSchema,
  alt: z.string(),
  sizes: ImagemSizesSchema,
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

export type ResultadoListagem = {
  ok: boolean;
  produtos: ProdutoResumo[];
};

function urlAbsoluta(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${urlBase}${url.startsWith('/') ? '' : '/'}${url}`;
}

function absolutizarSizes(sizes: Imagem['sizes']): Imagem['sizes'] {
  if (!sizes) return undefined;
  const resultado: Imagem['sizes'] = {};
  for (const chave of ['thumb', 'card', 'ficha'] as const) {
    const size = sizes[chave];
    if (size?.url) {
      resultado[chave] = { url: urlAbsoluta(size.url) };
    }
  }
  return resultado;
}

function normalizarImagem(bruto: unknown): Imagem | null {
  const analise = ImagemSchema.safeParse(bruto);
  if (!analise.success) return null;
  return {
    ...analise.data,
    url: urlAbsoluta(analise.data.url),
    sizes: absolutizarSizes(analise.data.sizes),
  };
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
    limit: '100',
    depth: '0',
  });

  try {
    const dados = await fetchJson(`/api/variantes?${params}`);
    const lista = z.object({ docs: z.array(VarianteSchema) }).safeParse(dados);
    if (!lista.success) return [];
    return lista.data.docs.slice().sort((a, b) => {
      const ia = ORDEM_TAMANHOS.indexOf(a.tamanho as (typeof ORDEM_TAMANHOS)[number]);
      const ib = ORDEM_TAMANHOS.indexOf(b.tamanho as (typeof ORDEM_TAMANHOS)[number]);
      const na = ia === -1 ? ORDEM_TAMANHOS.length : ia;
      const nb = ib === -1 ? ORDEM_TAMANHOS.length : ib;
      return na - nb;
    });
  } catch {
    return [];
  }
}

export async function listarProdutos(filtros?: {
  categoria?: string;
  categoriaSlug?: string;
}): Promise<ResultadoListagem> {
  const params = new URLSearchParams({
    'where[publicado][equals]': 'true',
    depth: '0',
    limit: '100',
    sort: '-createdAt',
  });

  if (filtros?.categoria) {
    // Filtro directo por id da categoria (aparece nas listagens da home
    // quando já temos o doc completo em mão).
    params.set('where[categoria][equals]', filtros.categoria);
  } else if (filtros?.categoriaSlug) {
    // Filtro por slug — o admin publica com slugs amigáveis e queremos
    // que a URL /categoria/[slug] funcione sem precisar de resolver o id
    // no lado da loja.
    params.set('where[categoria.slug][equals]', filtros.categoriaSlug);
  }

  let dados: unknown;
  try {
    dados = await fetchJson(`/api/produtos?${params}`);
  } catch (erro) {
    console.error('Falha a listar produtos:', erro);
    return { ok: false, produtos: [] };
  }

  const lista = z.object({ docs: z.array(ProdutoBaseSchema) }).safeParse(dados);
  if (!lista.success) return { ok: false, produtos: [] };

  const produtos = await Promise.all(
    lista.data.docs.map(async (produto) => {
      const [primeira] = await imagensDoProduto(produto.id, 1);
      return { ...produto, imagem_principal: primeira ?? null };
    }),
  );

  return { ok: true, produtos };
}

// Categorias publicadas, ordenadas pelo campo `ordem` (menor primeiro).
// Usadas para o menu dinâmico do Header e para a página /categoria/[slug].

const CategoriaSchema = z.object({
  id: IdSchema,
  nome: z.string(),
  slug: z.string(),
  ordem: z.number().nullable().optional(),
  descricao: z.string().nullable().optional(),
});
export type Categoria = z.infer<typeof CategoriaSchema>;

export async function listarCategorias(): Promise<Categoria[]> {
  const params = new URLSearchParams({
    'where[publicado][equals]': 'true',
    depth: '0',
    limit: '100',
    sort: 'ordem',
  });

  try {
    const dados = await fetchJson(`/api/categorias?${params}`);
    const lista = z.object({ docs: z.array(CategoriaSchema) }).safeParse(dados);
    if (!lista.success) return [];
    return lista.data.docs;
  } catch {
    return [];
  }
}

export async function obterCategoriaPorSlug(slug: string): Promise<Categoria | null> {
  const params = new URLSearchParams({
    'where[slug][equals]': slug,
    'where[publicado][equals]': 'true',
    depth: '0',
    limit: '1',
  });

  try {
    const dados = await fetchJson(`/api/categorias?${params}`);
    const lista = z.object({ docs: z.array(CategoriaSchema) }).safeParse(dados);
    if (!lista.success || lista.data.docs.length === 0) return null;
    return lista.data.docs[0]!;
  } catch {
    return null;
  }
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
