import { z } from 'zod';

const urlBase = import.meta.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000';

const ImagemSchema = z.object({
  id: z.string(),
  url: z.string().url(),
  alt: z.string(),
});

const VarianteSchema = z.object({
  id: z.string(),
  tamanho: z.string(),
  cor: z.string(),
  sku: z.string(),
  stock: z.number().int().nonnegative(),
});

const ProdutoResumoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  nome: z.string(),
  preco_cent: z.number().int().nonnegative(),
  imagem_principal: ImagemSchema.nullable(),
});

const ProdutoDetalheSchema = ProdutoResumoSchema.extend({
  descricao: z.string().nullable(),
  descricao_composicao: z.string().nullable(),
  descricao_medidas: z.string().nullable(),
  imagens: z.array(ImagemSchema),
  variantes: z.array(VarianteSchema),
});

export type ProdutoResumo = z.infer<typeof ProdutoResumoSchema>;
export type ProdutoDetalhe = z.infer<typeof ProdutoDetalheSchema>;

async function chamar<T>(caminho: string, schema: z.ZodSchema<T>): Promise<T> {
  const resposta = await fetch(`${urlBase}${caminho}`, {
    headers: { Accept: 'application/json' },
  });

  if (!resposta.ok) {
    throw new Error(`Payload API ${resposta.status}: ${caminho}`);
  }

  const dados = await resposta.json();
  return schema.parse(dados);
}

export async function listarProdutos(filtros?: { categoria?: string }): Promise<ProdutoResumo[]> {
  const params = new URLSearchParams({
    'where[publicado][equals]': 'true',
    'depth': '1',
    'limit': '100',
  });

  if (filtros?.categoria) {
    params.set('where[categoria][equals]', filtros.categoria);
  }

  const resposta = await fetch(`${urlBase}/api/produtos?${params}`);
  if (!resposta.ok) {
    console.error('Falha a listar produtos:', resposta.status);
    return [];
  }

  const dados = await resposta.json();
  const lista = z.object({ docs: z.array(ProdutoResumoSchema) }).safeParse(dados);
  return lista.success ? lista.data.docs : [];
}

export async function obterProdutoPorSlug(slug: string): Promise<ProdutoDetalhe | null> {
  const params = new URLSearchParams({
    'where[slug][equals]': slug,
    'where[publicado][equals]': 'true',
    'depth': '2',
    'limit': '1',
  });

  const resposta = await fetch(`${urlBase}/api/produtos?${params}`);
  if (!resposta.ok) return null;

  const dados = await resposta.json();
  const primeiro = dados.docs?.[0];
  if (!primeiro) return null;

  const analise = ProdutoDetalheSchema.safeParse(primeiro);
  return analise.success ? analise.data : null;
}
