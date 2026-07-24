import type { APIRoute } from 'astro';
import { z } from 'zod';

// Endpoint público que devolve o estado do stock por variante (SKU) em
// buckets — nunca números concretos. Devolver quantidades exactas permite
// que bots enumerem SKUs e detectem raridade para sniping (padrão
// sneaker-bot). Buckets são suficientes para o storefront mostrar
// "esgotado" ou "só resta um", sem dar munição a scrapers.
//
// Cache-Control curto (30s) mais uma revalidação cliente-side reduzem
// carga na API do Payload em picos.

export const prerender = false;

const Query = z.object({
  sku: z.string().min(1).max(120),
});

const urlBase = import.meta.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000';

type Bucket = 'esgotado' | 'baixo' | 'ok';

function classificar(stock: number): Bucket {
  if (stock <= 0) return 'esgotado';
  if (stock <= 2) return 'baixo';
  return 'ok';
}

export const GET: APIRoute = async ({ url }) => {
  const analise = Query.safeParse({
    sku: url.searchParams.get('sku') ?? '',
  });
  if (!analise.success) {
    return new Response(JSON.stringify({ erro: 'sku inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const params = new URLSearchParams({
    'where[sku][equals]': analise.data.sku,
    depth: '0',
    limit: '1',
  });

  try {
    const resposta = await fetch(`${urlBase}/api/variantes?${params}`, {
      headers: { Accept: 'application/json' },
    });
    if (!resposta.ok) {
      return new Response(JSON.stringify({ estado: 'ok' as Bucket }), {
        // Falha silenciosa em "ok" é mais amiga do utilizador do que 500 —
        // pior que mostrar "só resta um" errado é bloquear compra por um
        // hiccup de API.
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const dados = (await resposta.json()) as { docs: Array<{ stock?: number }> };
    const stock = dados.docs[0]?.stock ?? 0;
    return new Response(JSON.stringify({ estado: classificar(stock) }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=30, s-maxage=30',
      },
    });
  } catch {
    return new Response(JSON.stringify({ estado: 'ok' as Bucket }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
