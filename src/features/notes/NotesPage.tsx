import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronLeft, Eye, NotebookPen, PenLine, Pin, PinOff, Plus, Search, Trash2, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { confirmAction, toast } from '@/store/useUI';
import { useLocale, useT } from '@/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { Markdown } from '@/components/ui/Markdown';
import { plainText, toggleTaskLine } from '@/lib/markdown';
import { useDebouncedCallback, useMediaQuery } from '@/lib/hooks';
import { parseTags } from '@/features/tasks/meta';
import type { Note } from '@/data/types';
import { cn } from '@/lib/cn';

const norm = (s: string) => s.toLocaleLowerCase('tr');
const openEditors = new Map<string, number>();

export default function NotesPage() {
  const { id } = useParams();
  const t = useT();
  const navigate = useNavigate();
  const notes = useStore((s) => s.notes);
  const categories = useStore((s) => s.categories);
  const desktop = useMediaQuery('(min-width: 1024px)');
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return [...notes]
      .filter((n) => (!cat || n.categoryId === cat) && (!q || norm(n.title).includes(q) || norm(plainText(n.content)).includes(q) || n.tags.some((x) => norm(x).includes(q))))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, query, cat]);
  const pinned = filtered.filter((n) => n.pinned);
  const others = filtered.filter((n) => !n.pinned);
  const current = notes.find((n) => n.id === id);

  const create = () => {
    const n = useStore.getState().addNote({ categoryId: cat });
    navigate(`/notes/${n.id}`);
  };

  const list = (
    <div>
      <label className="relative mb-3 block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('notes.searchPlaceholder')} className="field !rounded-full !py-2.5 !pl-10" aria-label={t('common.search')} />
        {query && (
          <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" aria-label={t('common.close')}>
            <X size={15} />
          </button>
        )}
      </label>
      {categories.length > 0 && (
        <div className="scroll-x -mx-4 mb-4 flex gap-1.5 px-4 sm:mx-0 sm:px-0">
          <button className="chip" data-active={!cat} onClick={() => setCat(null)}>
            {t('common.all')}
          </button>
          {categories.map((c) => (
            <button key={c.id} className="chip" data-active={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
              {c.name}
            </button>
          ))}
        </div>
      )}
      {notes.length === 0 ? (
        <EmptyState
          icon={<NotebookPen size={26} />}
          title={t('notes.empty.title')}
          body={t('notes.empty.body')}
          action={
            <Button variant="primary" icon={<Plus size={16} />} onClick={create}>
              {t('notes.new')}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState compact icon={<Search size={24} />} title={t('notes.noResults')} />
      ) : (
        <div className="flex flex-col gap-5">
          {pinned.length > 0 && <NoteGroup title={t('notes.pinned')} notes={pinned} activeId={id} />}
          {others.length > 0 && <NoteGroup title={pinned.length ? t('notes.others') : undefined} notes={others} activeId={id} />}
        </div>
      )}
    </div>
  );

  if (!desktop && id) {
    return current ? <NoteEditor key={current.id} note={current} /> : <MissingNote />;
  }

  return (
    <div>
      <PageHeader
        back="/"
        title={t('notes.title')}
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={16} />} onClick={create} aria-label={t('notes.new')}>
            <span className="hidden sm:inline">{t('notes.new')}</span>
          </Button>
        }
      />
      {desktop ? (
        <div className="grid grid-cols-[340px_1fr] gap-5">
          <div className="max-h-[calc(100dvh-160px)] overflow-y-auto pr-1">{list}</div>
          <div className="card min-h-[60vh] p-6">
            {current ? (
              <NoteEditor key={current.id} note={current} embedded />
            ) : (
              <EmptyState icon={<PenLine size={26} />} title={t('notes.select')} />
            )}
          </div>
        </div>
      ) : (
        list
      )}
    </div>
  );
}

function MissingNote() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/notes', { replace: true });
  }, [navigate]);
  return null;
}

function NoteGroup({ title, notes, activeId }: { title?: string; notes: Note[]; activeId?: string }) {
  const navigate = useNavigate();
  const t = useT();
  const locale = useLocale();
  const categories = useStore((s) => s.categories);
  return (
    <section>
      {title && <h3 className="mb-2 px-1 text-[11.5px] font-medium uppercase tracking-wider text-muted">{title}</h3>}
      <motion.ul layout className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <AnimatePresence initial={false}>
          {notes.map((n) => {
            const c = categories.find((x) => x.id === n.categoryId);
            const excerpt = plainText(n.content);
            return (
              <motion.li key={n.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}>
                <button
                  onClick={() => navigate(`/notes/${n.id}`)}
                  className={cn('card-soft block w-full p-3.5 text-left transition-colors hover:border-neon/30', activeId === n.id && 'border-neon/45 bg-surface/60')}
                >
                  <span className="flex items-center gap-2">
                    {n.pinned && <Pin size={12} className="shrink-0 text-neon" />}
                    <span className="truncate text-[14.5px] font-medium">{n.title || t('notes.untitled')}</span>
                  </span>
                  {excerpt && <span className="mt-1 line-clamp-2 block text-[12.5px] leading-relaxed text-muted">{excerpt}</span>}
                  <span className="mt-2 flex items-center gap-2 text-[11px] text-muted/80">
                    {new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(new Date(n.updatedAt))}
                    {c && (
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.color }} /> {c.name}
                      </span>
                    )}
                    {n.tags.slice(0, 2).map((tag) => (
                      <span key={tag} className="text-neon/80">
                        #{tag}
                      </span>
                    ))}
                  </span>
                </button>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
    </section>
  );
}

function NoteEditor({ note, embedded }: { note: Note; embedded?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const navigate = useNavigate();
  const categories = useStore((s) => s.categories);
  const updateNote = useStore((s) => s.updateNote);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState(note.tags.join(', '));
  const [mode, setMode] = useState<'write' | 'preview'>(note.content ? 'preview' : 'write');
  const [saving, setSaving] = useState(false);
  const latest = useRef({ title, content, tags });
  latest.current = { title, content, tags };

  const persist = useDebouncedCallback(() => {
    const cur = latest.current;
    updateNote(note.id, { title: cur.title, content: cur.content, tags: parseTags(cur.tags) });
    setSaving(false);
  }, 450);

  const change = (patch: Partial<{ title: string; content: string; tags: string }>) => {
    if (patch.title !== undefined) setTitle(patch.title);
    if (patch.content !== undefined) setContent(patch.content);
    if (patch.tags !== undefined) setTags(patch.tags);
    setSaving(true);
    persist();
  };

  // Flush on leave; drop notes that were never written in. The check is deferred
  // so a remount of the same note (StrictMode, layout switch) does not delete it.
  useEffect(() => {
    const id = note.id;
    openEditors.set(id, (openEditors.get(id) ?? 0) + 1);
    return () => {
      openEditors.set(id, (openEditors.get(id) ?? 1) - 1);
      const cur = latest.current;
      window.setTimeout(() => {
        if ((openEditors.get(id) ?? 0) > 0) return;
        const st = useStore.getState();
        const stored = st.notes.find((n) => n.id === id);
        if (!stored) return;
        if (!cur.title.trim() && !cur.content.trim()) st.deleteNote(id);
        else if (stored.title !== cur.title || stored.content !== cur.content) st.updateNote(id, { title: cur.title, content: cur.content, tags: parseTags(cur.tags) });
      }, 0);
    };
  }, [note.id]);

  const remove = async () => {
    const ok = await confirmAction({ title: t('common.confirmDelete'), body: title || t('notes.untitled'), confirmLabel: t('common.delete'), danger: true });
    if (!ok) return;
    const removed = useStore.getState().deleteNote(note.id);
    navigate('/notes');
    if (removed) toast(t('common.deleted'), { action: { label: t('common.undo'), onClick: () => useStore.getState().restore('notes', removed) } });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn(!embedded && 'pt-2')}>
      <div className="mb-4 flex items-center gap-2">
        {!embedded && (
          <button onClick={() => navigate('/notes')} className="-ml-1.5 flex items-center gap-0.5 text-[13px] text-muted hover:text-fg">
            <ChevronLeft size={18} /> {t('notes.title')}
          </button>
        )}
        <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-muted" aria-live="polite">
          {saving ? (
            t('notes.saving')
          ) : (
            <>
              <Check size={12} className="text-neon" /> {t('notes.autosaved')}
            </>
          )}
        </span>
        <div className="flex rounded-full border border-line bg-card p-0.5">
          {(['write', 'preview'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn('flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px]', mode === m ? 'bg-surface text-fg' : 'text-muted')}
              aria-pressed={mode === m}
              aria-label={t(m === 'write' ? 'notes.write' : 'notes.preview')}
            >
              {m === 'write' ? <PenLine size={13} /> : <Eye size={13} />}
              <span className="hidden sm:inline">{t(m === 'write' ? 'notes.write' : 'notes.preview')}</span>
            </button>
          ))}
        </div>
        <IconButton size="sm" label={note.pinned ? t('notes.unpin') : t('notes.pin')} onClick={() => updateNote(note.id, { pinned: !note.pinned })}>
          {note.pinned ? <PinOff size={14} className="text-neon" /> : <Pin size={14} />}
        </IconButton>
        <IconButton size="sm" label={t('common.delete')} onClick={remove}>
          <Trash2 size={14} />
        </IconButton>
      </div>

      <input
        value={title}
        onChange={(e) => change({ title: e.target.value })}
        placeholder={t('notes.titlePlaceholder')}
        className="w-full bg-transparent text-[26px] font-semibold tracking-[-0.03em] outline-none placeholder:text-muted/50"
        aria-label={t('common.title')}
      />
      <p className="mb-4 mt-1 text-[11.5px] text-muted">
        {t('notes.edited', { t: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(note.updatedAt)) })}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {mode === 'write' ? (
          <motion.textarea
            key="w"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            autoFocus={!note.content}
            value={content}
            onChange={(e) => change({ content: e.target.value })}
            placeholder={t('notes.contentPlaceholder')}
            className="min-h-[45vh] w-full resize-none bg-transparent font-[inherit] text-[15px] leading-[1.7] outline-none placeholder:text-muted/50"
            aria-label={t('common.notes')}
          />
        ) : (
          <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-[30vh] cursor-text" onDoubleClick={() => setMode('write')}>
            {content.trim() ? (
              <Markdown source={content} onToggleTask={(line) => change({ content: toggleTaskLine(content, line) })} />
            ) : (
              <p className="text-muted">{t('notes.contentPlaceholder')}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-6 flex flex-col gap-3 border-t border-line/70 pt-4 sm:flex-row">
        <select value={note.categoryId ?? ''} onChange={(e) => updateNote(note.id, { categoryId: e.target.value || null })} className="field sm:!w-48" aria-label={t('common.category')}>
          <option value="">{t('common.category')}: {t('common.none')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input value={tags} onChange={(e) => change({ tags: e.target.value })} placeholder={`${t('common.tags')} — ${t('common.tagsHint')}`} className="field flex-1" aria-label={t('common.tags')} />
      </div>
    </motion.div>
  );
}
