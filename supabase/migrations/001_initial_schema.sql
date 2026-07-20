-- =============================================================================
-- Schema inicial — loja de roupa com backoffice
-- Convenção: tabelas em minúsculas, colunas em snake_case, PT-PT em textos
-- =============================================================================

-- Extensões necessárias
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- =============================================================================
-- PRODUTOS
-- =============================================================================
create table produtos (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  nome text not null,
  descricao text,
  descricao_composicao text,
  descricao_medidas text,
  categoria text not null,
  coleccao text,
  preco_cent integer not null check (preco_cent >= 0),
  custo_cent integer check (custo_cent >= 0),
  publicado boolean not null default false,
  criado_em timestamptz not null default now(),
  actualizado_em timestamptz not null default now()
);

create index produtos_slug_idx on produtos (slug);
create index produtos_publicado_idx on produtos (publicado) where publicado = true;
create index produtos_categoria_idx on produtos (categoria);

-- =============================================================================
-- VARIANTES (tamanho × cor) — 1 produto : N variantes
-- =============================================================================
create table variantes (
  id uuid primary key default uuid_generate_v4(),
  produto_id uuid not null references produtos(id) on delete cascade,
  tamanho text not null,
  cor text not null,
  sku text unique not null,
  codigo_barras text,
  stock integer not null default 0 check (stock >= 0),
  peso_gramas integer,
  medidas_cm jsonb,
  criado_em timestamptz not null default now(),
  actualizado_em timestamptz not null default now(),
  unique (produto_id, tamanho, cor)
);

create index variantes_produto_idx on variantes (produto_id);
create index variantes_sku_idx on variantes (sku);
create index variantes_stock_idx on variantes (stock) where stock > 0;

-- =============================================================================
-- IMAGENS — associadas a produto (não a variante — reutilizadas)
-- =============================================================================
create table imagens (
  id uuid primary key default uuid_generate_v4(),
  produto_id uuid not null references produtos(id) on delete cascade,
  url text not null,
  alt text not null,
  ordem integer not null default 0,
  variante_id uuid references variantes(id) on delete set null,
  criado_em timestamptz not null default now()
);

create index imagens_produto_idx on imagens (produto_id, ordem);

-- =============================================================================
-- CLIENTES
-- =============================================================================
create table clientes (
  id uuid primary key default uuid_generate_v4(),
  email citext unique not null,
  nome text,
  telefone text,
  nif text,
  aceitou_marketing boolean not null default false,
  aceitou_marketing_em timestamptz,
  criado_em timestamptz not null default now(),
  actualizado_em timestamptz not null default now()
);

create index clientes_email_idx on clientes (email);

-- =============================================================================
-- MORADAS — 1 cliente : N moradas
-- =============================================================================
create table moradas (
  id uuid primary key default uuid_generate_v4(),
  cliente_id uuid not null references clientes(id) on delete cascade,
  tipo text not null check (tipo in ('envio', 'facturacao')),
  nome_destinatario text not null,
  rua text not null,
  numero text,
  andar text,
  codigo_postal text not null,
  localidade text not null,
  pais text not null default 'PT',
  telefone text,
  criado_em timestamptz not null default now()
);

create index moradas_cliente_idx on moradas (cliente_id);

-- =============================================================================
-- ENCOMENDAS
-- =============================================================================
create type estado_encomenda as enum (
  'pendente',      -- criada, aguarda pagamento (Multibanco)
  'paga',          -- confirmada pelo gateway
  'em_preparacao', -- staff a preparar
  'expedida',      -- entregue à transportadora
  'entregue',      -- confirmada pelo cliente ou pela transportadora
  'cancelada',
  'devolvida'
);

create table encomendas (
  id uuid primary key default uuid_generate_v4(),
  numero_sequencial serial unique not null,
  cliente_id uuid not null references clientes(id) on delete restrict,
  estado estado_encomenda not null default 'pendente',
  moeda text not null default 'EUR',
  subtotal_cent integer not null check (subtotal_cent >= 0),
  desconto_cent integer not null default 0 check (desconto_cent >= 0),
  envio_cent integer not null default 0 check (envio_cent >= 0),
  iva_cent integer not null check (iva_cent >= 0),
  total_cent integer not null check (total_cent >= 0),
  morada_envio_id uuid references moradas(id),
  morada_facturacao_id uuid references moradas(id),
  nif_facturacao text,
  notas_cliente text,
  notas_internas text,
  stripe_payment_intent_id text unique,
  moloni_document_id text unique,
  moloni_atcud text,
  metodo_pagamento text,
  tracking_transportadora text,
  numero_tracking text,
  criado_em timestamptz not null default now(),
  actualizado_em timestamptz not null default now(),
  pago_em timestamptz,
  expedido_em timestamptz,
  entregue_em timestamptz
);

create index encomendas_cliente_idx on encomendas (cliente_id);
create index encomendas_estado_idx on encomendas (estado);
create index encomendas_criado_idx on encomendas (criado_em desc);
create index encomendas_stripe_idx on encomendas (stripe_payment_intent_id);

-- =============================================================================
-- LINHAS DA ENCOMENDA
-- =============================================================================
create table linhas_encomenda (
  id uuid primary key default uuid_generate_v4(),
  encomenda_id uuid not null references encomendas(id) on delete cascade,
  variante_id uuid not null references variantes(id) on delete restrict,
  quantidade integer not null check (quantidade > 0),
  preco_unitario_cent integer not null check (preco_unitario_cent >= 0),
  -- Snapshot dos dados no momento da encomenda (imutável)
  produto_nome_snapshot text not null,
  variante_tamanho_snapshot text not null,
  variante_cor_snapshot text not null,
  sku_snapshot text not null
);

create index linhas_encomenda_idx on linhas_encomenda (encomenda_id);

-- =============================================================================
-- DEVOLUÇÕES — 1 encomenda : N devoluções (parciais permitidas)
-- =============================================================================
create type estado_devolucao as enum (
  'pedida',
  'aprovada',
  'recebida',
  'reembolsada',
  'recusada'
);

create table devolucoes (
  id uuid primary key default uuid_generate_v4(),
  encomenda_id uuid not null references encomendas(id) on delete restrict,
  estado estado_devolucao not null default 'pedida',
  motivo text not null,
  notas_cliente text,
  notas_internas text,
  valor_reembolso_cent integer check (valor_reembolso_cent >= 0),
  stripe_refund_id text unique,
  moloni_credit_note_id text unique,
  criado_em timestamptz not null default now(),
  aprovada_em timestamptz,
  recebida_em timestamptz,
  reembolsada_em timestamptz
);

create index devolucoes_encomenda_idx on devolucoes (encomenda_id);
create index devolucoes_estado_idx on devolucoes (estado);

create table linhas_devolucao (
  id uuid primary key default uuid_generate_v4(),
  devolucao_id uuid not null references devolucoes(id) on delete cascade,
  linha_encomenda_id uuid not null references linhas_encomenda(id),
  quantidade integer not null check (quantidade > 0)
);

-- =============================================================================
-- WEBHOOK EVENTS — idempotência de Stripe e Moloni
-- =============================================================================
create table webhook_events (
  id uuid primary key default uuid_generate_v4(),
  provedor text not null check (provedor in ('stripe', 'moloni', 'transportadora')),
  event_id text not null,
  event_type text not null,
  payload jsonb not null,
  processado_em timestamptz,
  erro text,
  criado_em timestamptz not null default now(),
  unique (provedor, event_id)
);

create index webhook_events_processado_idx on webhook_events (processado_em) where processado_em is null;
create index webhook_events_criado_idx on webhook_events (criado_em desc);

-- =============================================================================
-- ADMIN USERS — separados de clientes; MFA obrigatório
-- =============================================================================
create type papel_admin as enum ('owner', 'operacoes', 'marketing', 'contabilidade');

create table admin_users (
  id uuid primary key default uuid_generate_v4(),
  email citext unique not null,
  papel papel_admin not null,
  activo boolean not null default true,
  mfa_secret text,
  mfa_activo boolean not null default false,
  ultimo_login timestamptz,
  criado_em timestamptz not null default now()
);

create index admin_users_email_idx on admin_users (email);

-- =============================================================================
-- AUDIT LOG — acções sensíveis no backoffice
-- =============================================================================
create table audit_log (
  id uuid primary key default uuid_generate_v4(),
  admin_id uuid references admin_users(id),
  accao text not null,
  entidade text not null,
  entidade_id uuid,
  detalhes jsonb,
  ip_hash text,
  criado_em timestamptz not null default now()
);

create index audit_log_admin_idx on audit_log (admin_id, criado_em desc);
create index audit_log_entidade_idx on audit_log (entidade, entidade_id);
create index audit_log_criado_idx on audit_log (criado_em desc);

-- =============================================================================
-- TRIGGER — actualizar actualizado_em
-- =============================================================================
create or replace function actualizar_actualizado_em()
returns trigger as $$
begin
  new.actualizado_em = now();
  return new;
end;
$$ language plpgsql;

create trigger produtos_actualizado before update on produtos
  for each row execute function actualizar_actualizado_em();

create trigger variantes_actualizado before update on variantes
  for each row execute function actualizar_actualizado_em();

create trigger clientes_actualizado before update on clientes
  for each row execute function actualizar_actualizado_em();

create trigger encomendas_actualizado before update on encomendas
  for each row execute function actualizar_actualizado_em();
