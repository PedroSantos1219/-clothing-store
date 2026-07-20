-- =============================================================================
-- Row Level Security — rede de segurança
-- Nota: o storefront fala com Payload, não directamente com o Postgres.
-- Estas policies são a última linha de defesa se algo escapa.
-- =============================================================================

-- Activar RLS em TODAS as tabelas com dados sensíveis
alter table produtos enable row level security;
alter table variantes enable row level security;
alter table imagens enable row level security;
alter table clientes enable row level security;
alter table moradas enable row level security;
alter table encomendas enable row level security;
alter table linhas_encomenda enable row level security;
alter table devolucoes enable row level security;
alter table linhas_devolucao enable row level security;
alter table webhook_events enable row level security;
alter table admin_users enable row level security;
alter table audit_log enable row level security;

-- =============================================================================
-- POLICIES — leitura pública controlada
-- Produtos e variantes publicadas são visíveis por anon
-- =============================================================================
create policy "produtos publicos publicados"
  on produtos for select
  to anon
  using (publicado = true);

create policy "produtos admin tudo"
  on produtos for all
  to service_role
  using (true) with check (true);

create policy "variantes de produtos publicados"
  on variantes for select
  to anon
  using (exists (
    select 1 from produtos p where p.id = variantes.produto_id and p.publicado = true
  ));

create policy "variantes admin tudo"
  on variantes for all
  to service_role
  using (true) with check (true);

create policy "imagens de produtos publicados"
  on imagens for select
  to anon
  using (exists (
    select 1 from produtos p where p.id = imagens.produto_id and p.publicado = true
  ));

create policy "imagens admin tudo"
  on imagens for all
  to service_role
  using (true) with check (true);

-- =============================================================================
-- POLICIES — clientes e encomendas
-- anon: NADA. Só via API do Payload (service_role).
-- Cliente autenticado vê APENAS as suas próprias encomendas via app.
-- =============================================================================
create policy "clientes só service_role"
  on clientes for all
  to service_role
  using (true) with check (true);

create policy "moradas só service_role"
  on moradas for all
  to service_role
  using (true) with check (true);

create policy "encomendas só service_role"
  on encomendas for all
  to service_role
  using (true) with check (true);

create policy "linhas_encomenda só service_role"
  on linhas_encomenda for all
  to service_role
  using (true) with check (true);

create policy "devolucoes só service_role"
  on devolucoes for all
  to service_role
  using (true) with check (true);

create policy "linhas_devolucao só service_role"
  on linhas_devolucao for all
  to service_role
  using (true) with check (true);

-- =============================================================================
-- POLICIES — webhook events e admin: só service_role
-- =============================================================================
create policy "webhook_events só service_role"
  on webhook_events for all
  to service_role
  using (true) with check (true);

create policy "admin_users só service_role"
  on admin_users for all
  to service_role
  using (true) with check (true);

create policy "audit_log leitura service_role"
  on audit_log for select
  to service_role
  using (true);

create policy "audit_log insert service_role"
  on audit_log for insert
  to service_role
  with check (true);

-- Ninguém apaga audit log — nem service_role
-- (se precisar de rotação, fazer a nível de retenção/particionamento)

-- =============================================================================
-- REVOGAR permissões default do anon nas tabelas sensíveis
-- =============================================================================
revoke all on clientes from anon;
revoke all on moradas from anon;
revoke all on encomendas from anon;
revoke all on linhas_encomenda from anon;
revoke all on devolucoes from anon;
revoke all on linhas_devolucao from anon;
revoke all on webhook_events from anon;
revoke all on admin_users from anon;
revoke all on audit_log from anon;
