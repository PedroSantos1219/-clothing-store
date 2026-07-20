# RUNBOOK — Operação da loja

O que fazer quando algo parte, quando é preciso mudar chaves, ou quando um cliente reporta um problema. Actualizar sempre que se aprender algo novo.

## Dev local sem Docker

O backoffice tem um adapter condicional: se `DATABASE_URL` estiver vazio, arranca em SQLite (ficheiro `apps/backoffice/dev.db`); se estiver definido, usa Postgres. Isto evita ter Docker ou uma instância Postgres a correr localmente.

**Arranque a frio (Windows/macOS/Linux):**

1. Copiar `.env.example` para `.env` e deixar `DATABASE_URL=` (vazio).
2. Definir `PAYLOAD_SECRET` — `openssl rand -hex 32` gera um bom.
3. Instalar dependências uma única vez:
   ```powershell
   pnpm install
   ```
4. Popular a base de dados com 5 produtos exemplo:
   ```powershell
   pnpm --filter backoffice seed
   ```
   O seed é idempotente — correr duas vezes não duplica registos. Gera placeholders JPEG em `apps/backoffice/scripts/imagens-exemplo/` na primeira execução.
5. Subir backoffice (`:3000`) e loja (`:4321`) em paralelo:
   ```powershell
   pnpm dev
   ```
6. Abrir `http://localhost:4321/loja` para ver a grelha e `http://localhost:3000/admin` para o backoffice.

**Reset do estado local:**

```powershell
rm apps/backoffice/dev.db
rm -r apps/backoffice/media
pnpm --filter backoffice seed
```

**Passar para Postgres:**

Definir `DATABASE_URL` no `.env` — no próximo `pnpm --filter backoffice dev` o Payload passa a usar Postgres. As migrations Postgres vivem em `apps/backoffice/src/migrations`; as SQLite em `src/migrations-sqlite`.

## Rollback de deploy

**Storefront (Cloudflare Pages):**
```powershell
npx wrangler pages deployment list --project-name loja-roupa
npx wrangler pages deployment rollback <deployment-id> --project-name loja-roupa
```

**Backoffice (Railway):**
```powershell
# Via UI: railway.app/project/<id>/deployments
# Ou via CLI:
railway rollback <deployment-id>
```

## Restaurar backup

**Supabase (via dashboard):**
1. Dashboard → Database → Backups.
2. Escolher backup do dia certo.
3. Clicar "Restore" — cria BD nova (não sobrescreve).
4. Trocar `DATABASE_URL` em produção para a BD restaurada.

**Backup externo semanal (R2):**
1. Descarregar `.sql.gz` da bucket R2.
2. `gunzip backup-YYYY-MM-DD.sql.gz`.
3. `psql $DATABASE_URL_NOVA < backup-YYYY-MM-DD.sql`.

## Rodar chaves

**Stripe:**
1. Stripe Dashboard → Developers → API keys → Create secret key.
2. Actualizar `STRIPE_SECRET_KEY` em Cloudflare Pages env vars.
3. Actualizar em Railway (backoffice) se aplicável.
4. Revogar chave antiga em Stripe Dashboard.
5. Rebuild + redeploy.

**Stripe webhook secret:**
1. Stripe Dashboard → Developers → Webhooks → o endpoint → Rotate secret.
2. Actualizar `STRIPE_WEBHOOK_SECRET` em Cloudflare Pages.
3. Redeploy.

**Supabase service_role_key:**
1. Supabase Dashboard → Project Settings → API → Reset service_role key.
2. Actualizar `SUPABASE_SERVICE_ROLE_KEY` em backoffice e nas Cloudflare Functions.
3. Redeploy.

**Moloni:**
1. Moloni → Integrações → API → Regenerar client_secret.
2. Actualizar `MOLONI_CLIENT_SECRET` em backoffice.
3. Redeploy.

## Webhook Stripe não confirma pagamento

Diagnóstico:
```powershell
# Ver eventos recentes no Stripe Dashboard
# Ou via CLI:
stripe events list --limit 20

# Ver registos internos:
psql $DATABASE_URL -c "select * from webhook_events where provedor='stripe' order by criado_em desc limit 20"
```

Se o evento chegou mas não processou:
- `psql $DATABASE_URL -c "select event_id, erro from webhook_events where provedor='stripe' and erro is not null"`
- Reprocessar manualmente via backoffice ou via `stripe events resend <event_id>`.

Se o evento nunca chegou:
- Verificar que o endpoint Cloudflare está de pé (`curl -X POST https://marca.pt/api/webhooks/stripe`).
- Verificar em Stripe Dashboard → Webhooks se há erros 4xx/5xx.
- Se HMAC falha: comparar `STRIPE_WEBHOOK_SECRET` em Cloudflare vs Stripe Dashboard.

## Cliente pagou mas diz que não recebeu confirmação

1. `psql $DATABASE_URL -c "select numero_sequencial, estado, stripe_payment_intent_id from encomendas where cliente_id = (select id from clientes where email='<email>') order by criado_em desc limit 5"`
2. Se encomenda em `pendente` mas Stripe confirma pago: manualmente `update encomendas set estado='paga', pago_em=now() where id='<uuid>'`.
3. Reenviar factura via Moloni.
4. Reenviar email de confirmação (via backoffice → resend).

## Domínio expirar

- Adicionar recorrência de pagamento anual no PTisp/Amen.
- Se já expirou: renovar imediatamente. DNS deverá voltar ao ar em ~1h após pagamento.
- Enquanto está fora, a loja fica offline. Não há muito a fazer além de renovar.

## Emails de confirmação vão para spam

- Verificar SPF: `dig TXT marca.pt +short | grep spf` — deve conter `include:_spf.resend.com` (ou equivalente).
- Verificar DKIM: `dig TXT resend._domainkey.marca.pt +short`.
- Verificar DMARC: `dig TXT _dmarc.marca.pt +short` — deve ter `v=DMARC1; p=quarantine; rua=mailto:dmarc@marca.pt`.
- Se faltar algum, adicionar no DNS do domínio.

## Backoffice inacessível

- Verificar Cloudflare Access: `admin.marca.pt` deve exigir login CF.
- Verificar Railway: `railway status`.
- Verificar logs: `railway logs`.

## Cliente pede eliminação de dados (RGPD)

1. Verificar identidade (email deve bater com o da encomenda).
2. `psql $DATABASE_URL`:
   ```sql
   update clientes set
     email = 'apagado-' || id || '@apagado.local',
     nome = null, telefone = null
   where email = '<email>';

   delete from moradas where cliente_id = (select id from clientes where email like 'apagado-%');
   ```
3. **NÃO** apagar encomendas nem facturas — obrigação fiscal de 10 anos.
4. Confirmar por email ao cliente.
5. Registar no log RGPD (`docs/RGPD-eliminacoes.md` — criar se não existir).

## Contactos de emergência

Preencher:

- Stripe suporte: `dashboard.stripe.com/support`
- Supabase suporte: `supabase.com/support`
- Moloni suporte: <numero>
- Cloudflare suporte: `dash.cloudflare.com/?to=/:account/support`
- Registrar DNS: <PTisp/Amen>
- CTT B2B: <número>
- Contabilista: <nome, email, telefone>
- DPO externo (se aplicável): <nome, email>

## RPO / RTO

- **RPO** (dado aceitável perder): 24 horas (backup diário Supabase).
- **RTO** (tempo até voltar ao ar): 4 horas (rollback CF Pages < 5min, restore BD ≤2h + smoke tests).

Se algum destes falha, revisitar plano de resiliência.
