# DECISOES.md

Registo das decisões arquitecturais deste projecto e placeholders que o Pedro tem de preencher antes de abrir a loja ao público.

## Decisões técnicas (tomadas)

| Decisão | Escolha | Razão |
|---|---|---|
| Arquitectura | Monorepo pnpm com `apps/loja` + `apps/backoffice` | Storefront e admin logicamente separados; deploy independente |
| Storefront | Astro 5 SSR em Cloudflare Pages | Performance no edge, custo baixo, adequado ao SEO de moda |
| Backoffice | Payload CMS 3 (Next 15) em Railway | Admin custom em React sem lutar contra framework |
| Base de dados | Supabase (Postgres + Auth + Storage) | Managed, RLS nativo, backups incluídos |
| Pagamentos | Stripe apenas (por enquanto) | Confirmado por Pedro em 2026-07-17. Ifthenpay adiado |
| Facturação | Moloni via API (activar em `/ciclo checkout`) | Software certificado AT, boa API PT |
| Emails | Resend | API simples, bom para transaccional |
| Auth admin | Payload nativo + MFA + Cloudflare Access | Defesa em profundidade |
| Hosting admin | Railway ou Fly.io | Suporta Payload + Postgres pool |
| DNS | Cloudflare | Já usado para Pages, integração nativa |

## Placeholders a preencher

Antes de abrir ao público, substituir em todo o projecto:

| Placeholder | Onde vive | O que colocar |
|---|---|---|
| `<NOME_DA_MARCA>` | `.env`, `Base.astro`, `Header.astro`, `Footer.astro`, páginas legais | Nome comercial |
| `<NIF>` | `Footer.astro`, `privacidade.astro`, `termos.astro` | NIF da empresa |
| `<morada fiscal>` | mesmos | Morada fiscal completa |
| `marca.pt` | `.env`, `astro.config.mjs`, `_headers`, `_redirects`, `robots.txt` | Domínio real |
| `admin.marca.pt` | `payload.config.ts`, `CLAUDE.md` | Subdomínio admin |
| `encomendas@marca.pt`, `privacidade@marca.pt` | páginas legais | Emails reais |
| `<X>€ de portes` | `envios.astro` | Preço real de portes |
| RAL do sector | `termos.astro` | Centro de Arbitragem competente (para moda: CNIACC ou equivalente) |

Depois de preencheres:
```powershell
# grep para confirmar que não sobra nenhum placeholder
grep -rn "<NOME_DA_MARCA>\|<NIF>\|<morada" apps/ --include="*.astro" --include="*.md" --include="*.ts"
```

## Decisões que ficam para o Pedro

Estas afectam custo e experiência do cliente. Não as tomo por ti.

- **Portes de envio:** grátis acima de X€ ou sempre pagos? Valor?
- **Devoluções:** custo do envio de retorno — grátis (marca absorve) ou cliente paga?
- **NIF na factura:** pedir sempre ou só quando o cliente preencher?
- **Ambiente PT/UE:** só PT ou toda a UE desde o dia 1? Afecta shipping e IOSS.
- **Multi-idioma:** só PT ou também EN? Se sim, quando?
- **Categorias reais de produto:** hoje o schema tem placeholder (T-shirts, Camisas, Sweatshirts, ...). Ajustar em `apps/backoffice/src/collections/Produtos.ts`.
- **Paleta de cores:** os `tokens.css` estão em preto/branco/cinza neutro. Marca escolhe.
- **Tipografia:** hoje serif genérica (Georgia). Escolher tipografia de marca e auto-hospedar em `apps/loja/public/fonts/`.

## O que precisa de contas externas antes do primeiro deploy

- Conta Stripe (modo teste primeiro, modo produção depois).
- Conta Supabase (project novo).
- Conta Moloni (para facturação certificada).
- Conta Resend (para email transaccional).
- Conta Cloudflare (Pages + Access).
- Conta Railway ou Fly.io (para Payload).
- Domínio `.pt` registado (PTisp, Amen).
- DNS SPF/DKIM/DMARC configurado no domínio.

## Segurança — o que tenho de garantir

Estas verificações são bloqueantes antes de qualquer deploy production:

- [ ] `.env` fora do repo (verificar `git ls-files | grep .env`).
- [ ] `gitleaks` limpo em CI.
- [ ] `pnpm audit --audit-level high` limpo.
- [ ] RLS activo em todas as tabelas (`002_rls_policies.sql` corrido).
- [ ] MFA activado em todas as contas admin.
- [ ] Cloudflare Access configurado em `admin.marca.pt`.
- [ ] Webhook Stripe com HMAC + idempotência (skeleton em `webhooks/stripe.ts`).
- [ ] CSP a passar em `securityheaders.com` (≥A).
- [ ] Backup Supabase testado (restore feito uma vez).
- [ ] SPF/DKIM/DMARC verdes.

## Histórico de decisões

- **2026-07-17** — Bootstrap. Fable 5 desenhou arquitectura, Opus 4.7 implementou skeleton. Stripe only para MVP, Ifthenpay adiado, Moloni para o primeiro `/ciclo checkout`.
