/**
 * Idempotência e registo de eventos de webhook.
 *
 * Skeleton — a implementação real chama o Payload local via API interna,
 * ou o Supabase directo com service_role. /ciclo checkout escolhe qual.
 */

const urlPayload = import.meta.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000';
const tokenInterno = import.meta.env.PAYLOAD_INTERNAL_TOKEN;

type Provedor = 'stripe' | 'moloni' | 'transportadora';

interface EventoWebhook {
  provedor: Provedor;
  event_id: string;
  event_type: string;
  payload: Record<string, unknown>;
}

async function chamarPayload(caminho: string, opcoes: RequestInit = {}) {
  return fetch(`${urlPayload}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(tokenInterno ? { Authorization: `Bearer ${tokenInterno}` } : {}),
      ...opcoes.headers,
    },
  });
}

export async function jaProcessado(provedor: Provedor, event_id: string): Promise<boolean> {
  try {
    const params = new URLSearchParams({
      'where[provedor][equals]': provedor,
      'where[event_id][equals]': event_id,
      'where[processado_em][exists]': 'true',
      limit: '1',
    });
    const resposta = await chamarPayload(`/api/webhook-events?${params}`);
    if (!resposta.ok) return false;
    const dados = await resposta.json();
    return (dados.totalDocs ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function registarEventoWebhook(evento: EventoWebhook): Promise<void> {
  try {
    await chamarPayload('/api/webhook-events', {
      method: 'POST',
      body: JSON.stringify(evento),
    });
  } catch (erro) {
    console.error('[webhook-events] falhou registo:', erro);
  }
}

export async function marcarProcessado(provedor: Provedor, event_id: string): Promise<void> {
  try {
    await chamarPayload(`/api/webhook-events/${encodeURIComponent(event_id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ processado_em: new Date().toISOString() }),
    });
  } catch (erro) {
    console.error('[webhook-events] falhou marcarProcessado:', erro);
  }
}

export async function marcarErro(provedor: Provedor, event_id: string, mensagem: string): Promise<void> {
  try {
    await chamarPayload(`/api/webhook-events/${encodeURIComponent(event_id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ erro: mensagem }),
    });
  } catch (erro) {
    console.error('[webhook-events] falhou marcarErro:', erro);
  }
}
