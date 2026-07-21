// Parser mínimo lexical → HTML para os corpos de `Paginas`.
//
// Só cobre o que o seed inicial usa e o que o admin tende a produzir sem
// plugins extra: parágrafos, headings, listas, links, negrito/itálico.
// Isto evita puxar a dependência inteira de `@payloadcms/richtext-lexical`
// para o bundle Astro só para renderizar 5-7 páginas.
//
// Se o conteúdo do admin passar a usar embeds, uploads inline ou blocos
// custom, esta função deve devolver o HTML tal como está e nós adicionamos
// suporte incremental.

type LexicalNode = {
  type: string;
  version?: number;
  tag?: number | string;
  format?: number | string;
  url?: string;
  text?: string;
  listType?: 'bullet' | 'number';
  children?: LexicalNode[];
};

type LexicalRoot = {
  root?: LexicalNode;
};

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function nodesParaHtml(nodes: LexicalNode[] | undefined): string {
  if (!nodes || nodes.length === 0) return '';
  return nodes.map(nodeParaHtml).join('');
}

function nodeParaHtml(node: LexicalNode): string {
  const filhos = nodesParaHtml(node.children);
  switch (node.type) {
    case 'text': {
      const texto = escaparHtml(node.text ?? '');
      // Formato do lexical é bitfield: 1=bold, 2=italic, 4=strike, 8=underline
      const f = Number(node.format ?? 0);
      let saida = texto;
      if (f & 1) saida = `<strong>${saida}</strong>`;
      if (f & 2) saida = `<em>${saida}</em>`;
      if (f & 4) saida = `<s>${saida}</s>`;
      if (f & 8) saida = `<u>${saida}</u>`;
      return saida;
    }
    case 'paragraph':
      return `<p>${filhos}</p>`;
    case 'heading': {
      const nivel = String(node.tag ?? 'h2');
      return `<${nivel}>${filhos}</${nivel}>`;
    }
    case 'list': {
      const tag = node.listType === 'number' ? 'ol' : 'ul';
      return `<${tag}>${filhos}</${tag}>`;
    }
    case 'listitem':
      return `<li>${filhos}</li>`;
    case 'link': {
      const url = escaparHtml(node.url ?? '#');
      const externo = /^https?:\/\//i.test(url);
      const extras = externo ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${url}"${extras}>${filhos}</a>`;
    }
    case 'quote':
      return `<blockquote>${filhos}</blockquote>`;
    case 'linebreak':
      return '<br />';
    default:
      // Tipos desconhecidos: renderiza só os filhos, para não perder texto.
      return filhos;
  }
}

export function lexicalParaHtml(corpo: unknown): string {
  if (!corpo || typeof corpo !== 'object') return '';
  const root = (corpo as LexicalRoot).root;
  if (!root) return '';
  return nodesParaHtml(root.children);
}
