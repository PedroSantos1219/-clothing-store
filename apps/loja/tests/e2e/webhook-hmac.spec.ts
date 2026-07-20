import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';

const WEBHOOK_URL = process.env.WEBHOOK_URL ?? 'http://localhost:4173/api/webhooks/stripe';
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? 'whsec_test_secret';

function assinar(payload: string, secret: string, timestamp: number) {
  const signedPayload = `${timestamp}.${payload}`;
  const sig = crypto.createHmac('sha256', secret).update(signedPayload).digest('hex');
  return `t=${timestamp},v1=${sig}`;
}

test.describe('Webhook Stripe — HMAC + idempotência', () => {

  test('assinatura válida é aceite (200)', async ({ request }) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const payload = JSON.stringify({
      id: 'evt_test_valid_' + timestamp,
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_test', amount: 5000, currency: 'eur' } },
    });

    const response = await request.post(WEBHOOK_URL, {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': assinar(payload, WEBHOOK_SECRET, timestamp),
      },
      data: payload,
    });

    expect(response.status()).toBe(200);
  });

  test('assinatura inválida é recusada (401 ou 400)', async ({ request }) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const payload = JSON.stringify({
      id: 'evt_test_invalid_' + timestamp,
      type: 'payment_intent.succeeded',
      data: {},
    });

    const response = await request.post(WEBHOOK_URL, {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': `t=${timestamp},v1=assinaturaerrada1234567890abcdef`,
      },
      data: payload,
    });

    expect([400, 401]).toContain(response.status());
  });

  test('sem assinatura é recusado', async ({ request }) => {
    const payload = JSON.stringify({ id: 'evt_no_sig', type: 'payment_intent.succeeded' });

    const response = await request.post(WEBHOOK_URL, {
      headers: { 'Content-Type': 'application/json' },
      data: payload,
    });

    expect([400, 401]).toContain(response.status());
  });

  test('idempotência — mesmo event.id não processa duas vezes', async ({ request }) => {
    const timestamp = Math.floor(Date.now() / 1000);
    const eventId = 'evt_test_idempotent_' + Date.now();
    const payload = JSON.stringify({
      id: eventId,
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_test_idem', amount: 5000, currency: 'eur' } },
    });

    const signature = assinar(payload, WEBHOOK_SECRET, timestamp);
    const headers = { 'Content-Type': 'application/json', 'Stripe-Signature': signature };

    const r1 = await request.post(WEBHOOK_URL, { headers, data: payload });
    expect(r1.status()).toBe(200);
    const b1 = await r1.text();

    const r2 = await request.post(WEBHOOK_URL, { headers, data: payload });
    expect(r2.status()).toBe(200);
    const b2 = await r2.text();

    // O segundo tem de indicar duplicado — nunca criar segunda factura/reserva.
    // Contract mínimo: response contém a palavra "duplicat" (duplicated/duplicado)
    // OU o servidor não incrementou qualquer contador que possamos verificar.
    expect(b2.toLowerCase()).toMatch(/duplicat|already|idempot/);
  });

  test('timestamp fora de janela de 5 min é recusado (anti-replay)', async ({ request }) => {
    const timestampAntigo = Math.floor(Date.now() / 1000) - 60 * 10;
    const payload = JSON.stringify({ id: 'evt_replay', type: 'payment_intent.succeeded', data: {} });

    const response = await request.post(WEBHOOK_URL, {
      headers: {
        'Content-Type': 'application/json',
        'Stripe-Signature': assinar(payload, WEBHOOK_SECRET, timestampAntigo),
      },
      data: payload,
    });

    expect([400, 401]).toContain(response.status());
  });
});
