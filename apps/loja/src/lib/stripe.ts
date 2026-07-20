import Stripe from 'stripe';

const chave = import.meta.env.STRIPE_SECRET_KEY;
if (!chave) {
  throw new Error('STRIPE_SECRET_KEY em falta no ambiente.');
}

export const stripe = new Stripe(chave, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
  telemetry: false,
  maxNetworkRetries: 3,
});

export const chavePublicaStripe = import.meta.env.PUBLIC_STRIPE_KEY;
if (!chavePublicaStripe) {
  console.warn('[stripe] PUBLIC_STRIPE_KEY em falta — o checkout não vai carregar.');
}
