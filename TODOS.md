# TODOS — decisões e trabalho pendente

Ficheiro alimentado pelo `/autoplan` de 2026-07-24 sobre o plano
*Redesign White Point* (marca rebatizada 2026-07-27; o plano original foi
escrito quando ainda era "Great White"). Cada linha resume um item que sai
da alçada do arquitecto (Claude) e precisa do dono da marca (Pedro) para
avançar.

## User Challenges do Plan Review

Estes vieram do gate final do `/autoplan` — dois modelos concordaram que
mereciam pausa antes de investir código nas fases seguintes.

- [ ] **Definir moat vs concorrência.** Escrever uma frase clara: *o que
      White Point faz que Ericeira Surf & Skate ou Finisterre não fazem?*
      Sem esta resposta, redesign é pintura de superfície. Impacto: sem
      resposta, não vale a pena a Fase B (redesign completo dos ecrãs)
      porque cada touchpoint continua a ler "outra boutique portuguesa".
- [ ] **Data-alvo de deploy.** Nomear uma data dura antes de arrancar
      Fase A (design system White Point) ou Fase B (redesign visual).
      Sem data, cenário de 6 meses = 110 commits perfeitos e zero peças
      vendidas.
- [ ] **Fotografia real.** Um fim-de-semana com 2-3 peças reais num
      surfista real numa praia portuguesa move mais a agulha do que 100
      commits de CSS. Sem produto real fotografado, os overrides em
      `.env.local` continuam a mostrar placeholders.
- [ ] **Payload vs Shopify pre-PMF.** Ambos os reviews questionaram a
      escolha de stack para o pre-lançamento. Shopify + custom theme faz
      launch em 7 dias sem infra Payload/Railway/Supabase. Decisão
      só do Pedro — envolve custo mensal, controlo, e ambição de longo
      prazo.
- [ ] **Waitlist ou hero product page em vez de redesign completo.** CEO
      recomendou começar com 1 SKU + email capture + Stripe Payment Link,
      ganhar 50 signups ou 1 pré-venda antes de investir 80-110 commits.

## Backlog priorizado (o que fazer quando o Pedro decidir os User Challenges)

### P1 — Necessário antes de deploy público
- [ ] **Design system White Point real.** Paleta oceânica definitiva (hex),
      fonts (recomendação de Design: Editorial New ou PP Neue Machina +
      Inter, evitar Fraunces/Anton), coral CTA (`#E85D3C` passa AA em
      `#0A2540` e `#F4F1EA`). Aplicar em `apps/loja/public/brand/` como
      overrides git-ignored. Ver `apps/loja/src/pages/design-system.astro`
      para a referência viva actual.
- [ ] **Redesign da home com hero cinemático.** Ordem vertical bloqueada:
      hero → 3 hero products com editorial → manifesto de 1 linha →
      journal. Vídeo ≤ 400 kb com `<video poster>` fallback. Suprimir em
      mobile 3G.
- [ ] **Redesign da ficha de produto.** Estados esgotado permanente vs
      temporário (com CTA notify-me), aviso `AvisoStock` já implementado.
      Descrição em prosa curta e declarativa ("Wears wet. Dries fast.
      Salt won't kill it."), não literária.
- [ ] **Redesign da listagem.** Grelha 2-col mobile, 3-col em 1024,
      4-col em 1440. Aspect ratio 4:5. Chip filter substituído por
      strip de colecções (lookbook style).
- [ ] **Add-to-cart drawer.** Slide-in da direita, 400 ms `--duracao-drawer`,
      mostra item adicionado + "Continuar" / "Ir ao carrinho".
- [ ] **`/impacto` real.** Quando o Pedro tiver métrica verificável de
      contribuição para causa (ex: fundo mar), preencher no admin.
- [ ] **Fonte de tráfego / distribuição.** Instagram-first, wholesale
      para surf shops, sponsoring de 1 surfista visível PT?
- [ ] **Ship date + página `/em-breve`** se o deploy não fica pronto na
      data-alvo. Melhor mostrar "coming X de Y" concreto que
      indefinição.

### P2 — Compliance e infra necessária para produção
- [ ] **MFA + Cloudflare Access em `admin.<dominio>.pt`.** Documentado em
      `ARQUITECTURA.md` mas não implementado. Instalar plugin Payload 2FA
      e config policy Cloudflare Access com screenshot no RUNBOOK.
- [ ] **Backup semanal Supabase → R2.** Criar
      `.github/workflows/backup-semanal.yml` com `pg_dump | gzip | rclone
      copy r2:...`, credenciais só via secrets. Testar restore uma vez.
- [ ] **SPF/DKIM/DMARC no domínio.** Publicar registos e verificar antes
      do primeiro `resend.emails.send`. DMARC mínimo `p=quarantine`.
- [ ] **Rate limit em `/api/carrinho`.** CF rate rule por IP+cookie antes
      de `/ciclo checkout` mexer em Stripe.
- [ ] **OG image PNG raster.** Facebook/LinkedIn/WhatsApp/Twitter
      rejeitam SVG em `og:image`. Gerar `og/default.png` 1200×630.
- [ ] **CSP sem `unsafe-inline` em `style-src`.** Passar a
      `'unsafe-hashes' 'sha256-...'` para as View Transitions, ou activar
      Astro 5 CSP experimental. Registar o risco assumido em `DECISOES.md`.

### P3 — Aparecem se o produto vingar
- [ ] **Movimentos de stock auditáveis** (a Fase D que foi cortada). Só
      faz sentido com > 5 encomendas por dia. Reintroduzir com Postgres
      obrigatório (drop SQLite), `SELECT FOR UPDATE`, index composto em
      `(variante, tipo, criado_em)`, e paginação no cron.
- [ ] **Cache Payload em Cloudflare KV.** O `obterSiteConfig()` em
      `apps/loja/src/lib/payload.ts` usa cache em memória — quebra em
      Workers isolates. Passar a KV ou Cache API quando o tráfego
      justificar.
- [ ] **Preview route com token env.** Rota `/preview?token=...` que
      renderiza tokens brand para partilhar screenshots com designers
      externos sem expor `.env.local`. Faz sentido quando houver
      designer real a critizar.
- [ ] **MesaDoDia com queries reais.** Substituir os 5 placeholders com
      `valor="—"` por queries Local API do Payload (vendas hoje,
      encomendas a preparar, stock crítico, devoluções abertas, top 5
      produtos 7 dias).

## Notas do `/autoplan`

- Restore point do plano original em
  `~/.gstack/projects/PedroSantos1219--clothing-store/main-autoplan-restore-*.md`.
- Plano completo com REVIEW REPORT em
  `~/.claude/plans/great-white-redesign.md`.
- Codex CLI indisponível na altura da revisão — pipeline correu em modo
  Claude subagent only. Uma segunda passagem com Codex poderá surface
  divergências adicionais.
