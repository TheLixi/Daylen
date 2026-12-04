import { Fragment, type ReactNode } from 'react';
import { parseMarkdown, type Inline } from '@/lib/markdown';

function renderInline(nodes: Inline[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case 'text':
        return <Fragment key={i}>{n.value}</Fragment>;
      case 'strong':
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(n.children)}</em>;
      case 'del':
        return <del key={i}>{renderInline(n.children)}</del>;
      case 'code':
        return <code key={i}>{n.value}</code>;
      case 'link':
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
            {renderInline(n.children)}
          </a>
        );
    }
  });
}

/** Safe Markdown → React renderer (no innerHTML). Task checkboxes are interactive. */
export function Markdown({ source, onToggleTask }: { source: string; onToggleTask?: (line: number) => void }) {
  const blocks = parseMarkdown(source);
  return (
    <div className="markdown text-[15px] text-fg/90">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading': {
            const H = `h${b.level}` as 'h1' | 'h2' | 'h3';
            return <H key={i}>{renderInline(b.children)}</H>;
          }
          case 'paragraph':
            return <p key={i}>{renderInline(b.children)}</p>;
          case 'blockquote':
            return <blockquote key={i}>{renderInline(b.children)}</blockquote>;
          case 'code':
            return (
              <pre key={i}>
                <code>{b.value}</code>
              </pre>
            );
          case 'hr':
            return <hr key={i} />;
          case 'list': {
            const L = b.ordered ? 'ol' : 'ul';
            return (
              <L key={i}>
                {b.items.map((item, j) =>
                  item.checked === null ? (
                    <li key={j}>{renderInline(item.children)}</li>
                  ) : (
                    <li key={j} className="task">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => onToggleTask?.(item.line)}
                        disabled={!onToggleTask}
                        className="mt-1.5 h-4 w-4 shrink-0 accent-[var(--neon)]"
                      />
                      <span className={item.checked ? 'text-muted line-through' : undefined}>{renderInline(item.children)}</span>
                    </li>
                  ),
                )}
              </L>
            );
          }
        }
      })}
    </div>
  );
}
