/**
 * Small, dependency-free Markdown parser producing a safe AST
 * (rendered to React elements — never via innerHTML).
 */

export type Inline =
  | { type: 'text'; value: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'del'; children: Inline[] }
  | { type: 'code'; value: string }
  | { type: 'link'; href: string; children: Inline[] };

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; children: Inline[] }
  | { type: 'paragraph'; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: ListItem[] }
  | { type: 'blockquote'; children: Inline[] }
  | { type: 'code'; value: string }
  | { type: 'hr' };

export interface ListItem {
  children: Inline[];
  /** null for normal items, boolean for task items */
  checked: boolean | null;
  /** source line index, used to toggle checkboxes in place */
  line: number;
}

const SAFE_URL = /^(https?:|mailto:)/i;

export function sanitizeUrl(url: string): string | null {
  const trimmed = url.trim();
  return SAFE_URL.test(trimmed) ? trimmed : null;
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  let i = 0;
  const pushText = () => {
    if (buf) out.push({ type: 'text', value: buf });
    buf = '';
  };
  while (i < src.length) {
    const rest = src.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(/^`([^`]+)`/))) {
      pushText();
      out.push({ type: 'code', value: m[1] });
      i += m[0].length;
    } else if ((m = rest.match(/^\*\*(.+?)\*\*/)) || (m = rest.match(/^__(.+?)__/))) {
      pushText();
      out.push({ type: 'strong', children: parseInline(m[1]) });
      i += m[0].length;
    } else if ((m = rest.match(/^~~(.+?)~~/))) {
      pushText();
      out.push({ type: 'del', children: parseInline(m[1]) });
      i += m[0].length;
    } else if ((m = rest.match(/^\*([^*\s][^*]*?)\*/)) || (m = rest.match(/^_([^_\s][^_]*?)_/))) {
      pushText();
      out.push({ type: 'em', children: parseInline(m[1]) });
      i += m[0].length;
    } else if ((m = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/))) {
      const href = sanitizeUrl(m[2]);
      pushText();
      if (href) out.push({ type: 'link', href, children: parseInline(m[1]) });
      else out.push({ type: 'text', value: m[1] });
      i += m[0].length;
    } else {
      buf += src[i];
      i++;
    }
  }
  pushText();
  return out;
}

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) blocks.push({ type: 'paragraph', children: parseInline(para.join(' ')) });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      flushPara();
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      blocks.push({ type: 'code', value: code.join('\n') });
      continue;
    }
    if (!trimmed) {
      flushPara();
      continue;
    }
    const h = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flushPara();
      blocks.push({ type: 'heading', level: h[1].length as 1 | 2 | 3, children: parseInline(h[2]) });
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushPara();
      blocks.push({ type: 'hr' });
      continue;
    }
    if (trimmed.startsWith('>')) {
      flushPara();
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) quote.push(lines[i++].trim().replace(/^>\s?/, ''));
      i--;
      blocks.push({ type: 'blockquote', children: parseInline(quote.join(' ')) });
      continue;
    }
    const listMatch = (l: string) => l.match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
    const lm = listMatch(line);
    if (lm) {
      flushPara();
      const ordered = /\d/.test(lm[1]);
      const items: ListItem[] = [];
      while (i < lines.length) {
        const m = listMatch(lines[i]);
        if (!m || /\d/.test(m[1]) !== ordered) break;
        const task = m[2].match(/^\[( |x|X)\]\s*(.*)$/);
        items.push({
          children: parseInline(task ? task[2] : m[2]),
          checked: task ? task[1].toLowerCase() === 'x' : null,
          line: i,
        });
        i++;
      }
      i--;
      blocks.push({ type: 'list', ordered, items });
      continue;
    }
    para.push(trimmed);
  }
  flushPara();
  return blocks;
}

/** Toggle a `- [ ]` checkbox on the given source line. */
export function toggleTaskLine(src: string, line: number): string {
  const lines = src.split('\n');
  const l = lines[line];
  if (l === undefined) return src;
  lines[line] = l.replace(/\[( |x|X)\]/, (_m, c: string) => (c.trim() ? '[ ]' : '[x]'));
  return lines.join('\n');
}

/** Plain-text excerpt for list previews and search. */
export function plainText(src: string): string {
  return src
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^\s*([-*+]|\d+[.)])\s+(\[( |x|X)\]\s*)?/gm, '')
    .replace(/[*_~`>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
