import React from 'react';
import type { DefaultServerCellComponentProps } from 'payload';

// Cell placeholder — o cálculo real de margem depende de custo_cent, que só é
// visível para owner/contabilidade. Implementação completa no ciclo backoffice-operacoes.
export default function MargemLiquidaCell(_props: DefaultServerCellComponentProps): React.JSX.Element {
  return <span style={{ color: '#999' }}>—</span>;
}
