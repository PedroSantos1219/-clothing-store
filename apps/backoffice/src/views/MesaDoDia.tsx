import React from 'react';
import type { AdminViewProps } from 'payload';

/**
 * Mesa do Dia — o único ecrã que o dono da loja precisa de ver ao chegar de manhã.
 *
 * Junta num só sítio:
 *  - Encomendas a expedir hoje (contagem + link)
 *  - Pagamentos Multibanco pendentes (aviso se estão perto de expirar)
 *  - Devoluções à espera de aprovação
 *  - Stock baixo (variantes com <5 unidades)
 *  - Erros de webhook recentes (últimas 24h)
 *
 * Todas as métricas são links para as views detalhadas.
 */
export default function MesaDoDia({ user }: AdminViewProps) {
  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '2rem', margin: 0 }}>
          Mesa do Dia
        </h1>
        <p style={{ color: '#666', marginTop: '0.5rem' }}>
          {new Date().toLocaleDateString('pt-PT', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
        }}
      >
        <CartaoMetrica
          titulo="A expedir hoje"
          valor="—"
          detalhe="Encomendas pagas, ainda por preparar"
          link="/admin/collections/encomendas?where[estado][equals]=paga"
        />
        <CartaoMetrica
          titulo="Multibanco pendente"
          valor="—"
          detalhe="Aviso se >12h sem pagar"
          link="/admin/collections/encomendas?where[estado][equals]=pendente"
        />
        <CartaoMetrica
          titulo="Devoluções por aprovar"
          valor="—"
          detalhe="Pedidas pelo cliente"
          link="/admin/collections/devolucoes?where[estado][equals]=pedida"
        />
        <CartaoMetrica
          titulo="Stock baixo"
          valor="—"
          detalhe="Variantes com <5 unidades"
          link="/admin/collections/variantes?where[stock][less_than]=5"
        />
        <CartaoMetrica
          titulo="Erros webhook (24h)"
          valor="—"
          detalhe="Stripe/Moloni falhados"
          link="/admin/collections/webhook-events?where[erro][exists]=true"
          alerta
        />
      </div>

      <p style={{ marginTop: '2rem', color: '#999', fontSize: '0.875rem' }}>
        Ecrã em construção. As métricas vão ser preenchidas por queries reais
        na próxima iteração via <code>/ciclo backoffice-operacoes</code>.
      </p>
    </div>
  );
}

function CartaoMetrica({
  titulo,
  valor,
  detalhe,
  link,
  alerta = false,
}: {
  titulo: string;
  valor: string;
  detalhe: string;
  link: string;
  alerta?: boolean;
}) {
  return (
    <a
      href={link}
      style={{
        display: 'block',
        padding: '1.25rem',
        border: `1px solid ${alerta ? '#b00020' : '#e5e5e5'}`,
        borderRadius: '4px',
        textDecoration: 'none',
        color: 'inherit',
        background: alerta ? '#fff5f5' : 'white',
      }}
    >
      <p style={{ margin: 0, fontSize: '0.75rem', color: '#666', textTransform: 'uppercase' }}>
        {titulo}
      </p>
      <p style={{ margin: '0.5rem 0', fontSize: '2rem', fontFamily: 'Georgia, serif' }}>
        {valor}
      </p>
      <p style={{ margin: 0, fontSize: '0.75rem', color: '#999' }}>{detalhe}</p>
    </a>
  );
}
