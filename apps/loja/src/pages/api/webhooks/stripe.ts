import type { APIRoute } from 'astro';
import { stripe } from '~lib/stripe';
import { registarEventoWebhook, jaProcessado, marcarProcessado, marcarErro } from '~lib/webhook-events';

export const prerender = false;

const JANELA_ANTI_REPLAY_S = 5 * 60;

/**
 * Webhook Stripe.
 *
 * Blindagens obrigatórias (Playbook cap. 04):
 * 1. Assinatura HMAC validada com constructEvent (timing-safe interno).
 * 2. Idempotência por event.id (registamos em webhook_events antes de processar).
 * 3. Anti-replay: rejeitamos eventos com timestamp fora de janela de 5 min.
 * 4. Responde 200 em <5s (processa em background se necessário).
 * 5. Estado da encomenda muda pelo evento confirmado, nunca por redirect no browser.
 */
export const POST: APIRoute = async ({ request }) => {
  const assinatura = request.headers.get('stripe-signature');
  if (!assinatura) {
    return new Response('Missing signature', { status: 401 });
  }

  const segredo = import.meta.env.STRIPE_WEBHOOK_SECRET;
  if (!segredo) {
    console.error('[webhook stripe] STRIPE_WEBHOOK_SECRET em falta');
    return new Response('Server misconfigured', { status: 500 });
  }

  const corpo = await request.text();

  let evento;
  try {
    evento = stripe.webhooks.constructEvent(corpo, assinatura, segredo);
  } catch (erro) {
    console.warn('[webhook stripe] assinatura inválida:', (erro as Error).message);
    return new Response('Invalid signature', { status: 401 });
  }

  // Anti-replay
  const agoraS = Math.floor(Date.now() / 1000);
  if (Math.abs(agoraS - evento.created) > JANELA_ANTI_REPLAY_S) {
    console.warn(`[webhook stripe] evento fora de janela: ${evento.id}`);
    return new Response('Event too old', { status: 400 });
  }

  // Idempotência
  const jaViu = await jaProcessado('stripe', evento.id);
  if (jaViu) {
    return new Response(JSON.stringify({ status: 'duplicate', event_id: evento.id }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  await registarEventoWebhook({
    provedor: 'stripe',
    event_id: evento.id,
    event_type: evento.type,
    payload: evento as unknown as Record<string, unknown>,
  });

  try {
    switch (evento.type) {
      case 'payment_intent.succeeded':
        // Skeleton: chamar handler dedicado — /ciclo checkout implementa
        console.info('[stripe] pagamento sucedido:', evento.data.object.id);
        break;

      case 'payment_intent.payment_failed':
        console.warn('[stripe] pagamento falhado:', evento.data.object.id);
        break;

      case 'charge.refunded':
        console.info('[stripe] reembolso:', evento.data.object.id);
        break;

      default:
        console.info('[stripe] evento não tratado:', evento.type);
    }

    await marcarProcessado('stripe', evento.id);
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (erro) {
    console.error('[webhook stripe] erro no processamento:', erro);
    await marcarErro('stripe', evento.id, (erro as Error).message);
    return new Response('Processing failed', { status: 500 });
  }
};
