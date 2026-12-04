import { describe, expect, it } from 'vitest';
import { parseInline, parseMarkdown, plainText, sanitizeUrl, toggleTaskLine } from './markdown';

describe('markdown', () => {
  it('parses headings, lists and task items with source lines', () => {
    const blocks = parseMarkdown('# Title\n\n- [ ] one\n- [x] two\n\n1. first');
    expect(blocks[0]).toMatchObject({ type: 'heading', level: 1 });
    expect(blocks[1]).toMatchObject({ type: 'list', ordered: false });
    const list = blocks[1] as Extract<(typeof blocks)[number], { type: 'list' }>;
    expect(list.items.map((i) => [i.checked, i.line])).toEqual([
      [false, 2],
      [true, 3],
    ]);
    expect(blocks[2]).toMatchObject({ type: 'list', ordered: true });
  });
  it('parses inline emphasis and code', () => {
    expect(parseInline('**b** and *i* and `c`').map((n) => n.type)).toEqual(['strong', 'text', 'em', 'text', 'code']);
  });
  it('drops unsafe link protocols', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeUrl('https://example.com')).toBe('https://example.com');
    expect(parseInline('[x](javascript:alert(1))')[0]).toMatchObject({ type: 'text' });
  });
  it('toggles a checkbox line in place', () => {
    expect(toggleTaskLine('- [ ] a\n- [x] b', 0)).toBe('- [x] a\n- [x] b');
    expect(toggleTaskLine('- [ ] a\n- [x] b', 1)).toBe('- [ ] a\n- [ ] b');
  });
  it('produces plain text excerpts', () => {
    expect(plainText('# Hi\n- [ ] **task** [link](https://x.y)')).toBe('Hi task link');
  });
});
