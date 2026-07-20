import type { APIRoute } from 'astro';
import { z } from 'zod';

export const prerender = false;

// Stub — o checkout real vem no /ciclo checkout. Aqui só validamos a intenção,
// marcamos um cookie de sinalização, e devolvemos para /carrinho com 303.
const Corpo = z.object({
  variante_id: z.string().min(1),
});

export const POST: APIRoute = async ({ request }) => {
  const dados = await request.formData();
  const analise = Corpo.safeParse({
    variante_id: String(dados.get('variante_id') ?? ''),
  });

  if (!analise.success) {
    return new Response('Pedido inválido', { status: 400 });
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: '/carrinho',
      'Set-Cookie': 'carrinho-pendente=1; Path=/; HttpOnly; SameSite=Lax; Secure',
    },
  });
};
