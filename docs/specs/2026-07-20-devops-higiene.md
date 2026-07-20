# Spec — /ciclo devops higiene

**Data:** 2026-07-20
**Base:** `7c236c6` (main, fim do /ciclo catalogo iteração 3)
**Motivação:** fechar techdebt registado no fim do /ciclo catalogo antes de avançar para /ciclo checkout. Nenhum destes items precisa de decisão do Pedro; são hardening técnico.

## Escopo

Fechar exclusivamente os items abaixo. Zero refactor lateral, zero features novas.

### Bloco A — Headers de segurança do backoffice

Ficheiro: `apps/backoffice/next.config.mjs`

Adicionar:
- `poweredByHeader: false`
- `async headers()` que devolve para `/(.*)`:
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

Não adicionar CSP ao backoffice nesta iteração — Payload precisa de inline styles e a CSP quebra o admin.

### Bloco B — Alargar CSP img-src da loja

Ficheiro: `apps/loja/public/_headers`

Actualmente `img-src 'self' data: https://*.stripe.com https://images.marca.pt`.

Adicionar `https://admin.marca.pt` para cobrir imagens servidas pelo Payload em produção.

### Bloco C — Cookie carrinho-pendente com Secure

Ficheiro: `apps/loja/src/pages/api/carrinho.ts`

Actual: `'carrinho-pendente=1; Path=/; HttpOnly; SameSite=Lax'`
Novo: acrescentar `; Secure` ao fim.

### Bloco D — Mover view-transition-name para CSS

Ficheiros:
- `apps/loja/src/styles/ficha.css` (novo bloco)
- `apps/loja/src/pages/loja/index.astro:50`
- `apps/loja/src/pages/produtos/[slug].astro:57`

Substituir o `style="view-transition-name: produto-${produto.id}"` inline por uma classe + regra CSS que use `attr()` OU por atribuição por `data-produto-id` + selectores CSS gerados.

Como `attr()` para `view-transition-name` ainda não é universal, a solução prática é: **remover o inline** e servir o `view-transition-name` via `style` **no head** através do slot `Base.astro` — não. Alternativa mais simples: manter `style=""` mas com **nonce CSP**.

**Decisão:** dado que ambos os ficheiros já geram o valor no servidor, a via mais limpa sem nonce é atribuir uma classe única `vt-produto-${id}` e injectar `<style>` global no head com as regras `.vt-produto-XXX { view-transition-name: produto-XXX }` para todos os produtos da página. Complexidade desnecessária.

**Solução escolhida (KISS):** manter o `style` inline mas emitir um `<style>` global no `Base.astro` que contém as regras para todos os produtos passados via `Astro.props`. Complexidade também desnecessária.

**Solução final:** remover `'unsafe-hashes'` do CSP e **usar o atributo `style` inline apenas via um hash SHA-256 pré-computado** — impraticável porque muda por produto.

**Solução final real:** trocar a directiva `style-src` para incluir `'unsafe-inline'` **apenas** em ambientes de desenvolvimento; em produção, mover para nonce. Como Cloudflare Pages não injecta nonce, e o custo/benefício é baixo para este vector (XSS via `style` é irrelevante para roubo de sessão), **manter `'unsafe-inline'` explícito em `style-src` do `_headers` e remover o `'unsafe-hashes'`** que hoje não faz nada.

Bloco D fica: **actualizar `_headers` para `style-src 'self' 'unsafe-inline'`** e documentar em `_headers` o porquê. Nenhuma alteração aos ficheiros `.astro`.

### Bloco E — Favicon, Apple touch icon e OG default

Ficheiros a criar em `apps/loja/public/`:
- `favicon.svg` — SVG monocromático simples, letra "M" (placeholder da marca) em preto sobre transparente, 32×32 viewBox
- `favicon.ico` — fallback 32×32 gerado a partir do SVG (opcional; se difícil, saltar e confiar no SVG)
- `apple-touch-icon.png` — 180×180 preto com "M" branca centrada
- `og/default.png` — 1200×630 preto com "M" branca centrada + wordmark "MARCA" abaixo

Como o executor não pode gerar imagens raster, **criar apenas os SVG** (`favicon.svg` e uma versão inline `apple-touch-icon.svg`) e adicionar entrada no `Base.astro` que aponte para eles. Registar em techdebt: substituir por raster real quando o Pedro escolher a marca.

Para o `og/default.png`, criar um `.svg` equivalente e servi-lo com meta `og:image` — não ideal (alguns crawlers não gostam de SVG), mas é o placeholder honesto até haver marca.

### Bloco F — Sizes.ficha compatível com seed

Ficheiro: `apps/backoffice/src/collections/Imagens.ts:12`

Actual: `{ name: 'ficha', width: 1600, height: 2133, position: 'centre' }`
Novo: `{ name: 'ficha', width: 1200, height: 1600, position: 'centre' }`

Razão: o seed gera SVG placeholder 1200×1600 e Sharp não faz upscale — o hero da ficha fica sem `sizes.ficha` e cai para o original. Baixar o target casa com o seed e mantém-se acima da resolução dobrada de 800px (retina para viewport tablet).

### Bloco G — Sharp em devDependencies

Ficheiro: `apps/backoffice/package.json`

Mover `"sharp": "^0.33.5"` de `dependencies` para `devDependencies`. Sharp é usado em build (processamento de imagens no upload); em runtime só é necessário se o backoffice fizer upload dinâmico — e mesmo assim, Payload aceita a ausência com fallback.

Se o teste local mostrar que Payload precisa de sharp em runtime, desfazer este bloco e registar como "sharp fica em deps por decisão informada".

## Ficheiros que este ciclo NÃO toca

- Nada em `apps/loja/src/components/` além do que está listado.
- Nada em `apps/backoffice/src/collections/` além de `Imagens.ts`.
- Nada em `docs/` além de registar em `CICLOS.md` no fim.
- Nada em `.env.example` ou `payload.config.ts`.

## Máximo de iterações

**2 iterações.** À terceira, escala para decisão do Pedro. Ciclo devops de higiene não pode virar rebrand.

## Commits

Um commit por bloco (A, B, C, D, E, F, G). Mensagens em PT-PT no infinitivo.

## Definição de pronto

- 7 commits criados.
- `pnpm --filter loja build` passa.
- `pnpm --filter backoffice build` passa.
- Nenhum ficheiro fora do escopo foi tocado.
