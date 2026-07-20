import React from 'react';
import type { DefaultServerCellComponentProps } from 'payload';

// Cell placeholder — o stock total é a soma das variantes do produto e requer
// query separada. Implementação completa no ciclo backoffice-operacoes.
export default function StockTotalCell(_props: DefaultServerCellComponentProps): React.JSX.Element {
  return <span style={{ color: '#999' }}>—</span>;
}
