'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Check, Share2 } from 'lucide-react';
import { demoLink, readDemo, signature, type DemoField } from '@/lib/share/demo';
import { getSiteUrl, problemReportUrl } from '@/lib/site-url';
import { DemoIdentity } from './DemoSlot';
import { EmbedDialog } from './EmbedDialog';
import type { EmbedId } from '@/lib/share/embeds';
import { shareUrl } from '@/lib/share/share-url';

type Register = (field: { current: DemoField }) => () => void;
const Registry = createContext<Register | null>(null);

// Register once. Read the latest committed value and handler at share/restore
// time, without making the frame rerender on every tick of an animation.
export function useDemoField(field: DemoField) {
  const register = useContext(Registry);
  const current = useRef(field);
  useLayoutEffect(() => { current.current = field; });
  useEffect(() => register?.(current), [register]);
}

export function DemoFields({ children, embedId }: { embedId?: EmbedId; children: ReactNode }) {
  const [fields] = useState(() => new Set<{ current: DemoField }>());
  const [count, setCount] = useState(0);
  const register = useCallback<Register>(field => {
    fields.add(field);
    setCount(fields.size);
    return () => {
      fields.delete(field);
      setCount(fields.size);
    };
  }, [fields]);
  return (
    <Registry value={register}>
      {children}
      {count > 0 && <DemoShare embedId={embedId} fields={() => Array.from(fields, f => f.current)} />}
    </Registry>
  );
}

// The lesson's direct children exist even when a ClientOnly demo is still
// a placeholder. Scroll there first so its IntersectionObserver can mount it.
export function useDemoTarget() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const locate = () => {
      const target = readDemo(location.hash);
      if (target) ref.current?.children[target.section]?.scrollIntoView?.({ block: 'center' });
    };
    locate();
    window.addEventListener('hashchange', locate);
    return () => window.removeEventListener('hashchange', locate);
  }, []);
  return ref;
}

function address(button: HTMLElement, fields: DemoField[], name?: string) {
  const root = button.closest('[data-lesson-content]');
  const frame = button.parentElement;
  if (!root || !frame) return null;
  const section = Array.from(root.children).findIndex(el => el.contains(frame));
  if (section < 0) return null;
  const heading = root.children[section].querySelector('h2,h3')?.textContent ?? '';
  const siblings = Array.from(root.children[section].querySelectorAll('[data-demo-share]'));
  const id = name ?? signature([heading, String(siblings.indexOf(button)), ...fields.map(f => f.key)]);
  return { section, id, frame };
}

// Embed identities survive changes to section headings and lesson order.
function embedSignature(fields: DemoField[]) {
  return signature(fields.map(field => field.key));
}

export function DemoShare({ name, fields, embedId: legacyId }: { embedId?: EmbedId; name?: string; fields: () => DemoField[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const embedId = useContext(DemoIdentity) ?? legacyId;
  const latest = useRef(fields);
  useLayoutEffect(() => { latest.current = fields; });
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback((text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 3500);
  }, []);

  useEffect(() => {
    const embedded = embedId && ref.current?.closest('[data-embed-view]')?.getAttribute('data-embed-view') === embedId;
    if (!embedded && !ref.current?.closest('[data-lesson-content]')) return;
    setVisible(!embedded);
    let job = 0;
    const restore = () => {
      clearTimeout(job);
      const target = readDemo(location.hash);
      if (!target || !ref.current) return;
      const list = latest.current();
      const here = embedded
        ? { section: 0, id: embedSignature(list), frame: ref.current }
        : address(ref.current, list, name);
      if (!here || here.section !== target.section || here.id !== target.id) return;
      const { values } = target;
      if (values.length !== list.length || !list.every((f, i) => f.accepts(values[i]))) {
        notify('These settings don’t fit this demo');
        return;
      }
      // Apply changes in sequence. Dependent controls can change their bounds
      // or share a single object setter, so refresh callbacks between commits.
      job = window.setTimeout(() => {
        for (const [i, value] of values.entries()) {
          const field = latest.current()[i];
          if (!field || field.key !== list[i].key || !field.accepts(value)) {
            notify('Some settings couldn’t be restored');
            return;
          }
          if (field.value !== value) flushSync(() => field.apply(value));
        }
        const restored = latest.current();
        notify(restored.length === values.length && restored.every((f, i) => f.value === values[i])
          ? 'Shared settings loaded' : 'Some settings couldn’t be restored');
        if (embedded) return;
        here.frame.style.scrollMarginTop = '4rem';
        here.frame.scrollIntoView?.({ block: 'start' });
      }, 0);
    };
    restore();
    window.addEventListener('hashchange', restore);
    return () => {
      clearTimeout(job);
      clearTimeout(timer.current);
      window.removeEventListener('hashchange', restore);
    };
  }, [name, notify, embedId]);

  const currentLink = () => {
    if (!ref.current) return null;
    const list = fields();
    const here = address(ref.current, list, name);
    return here ? demoLink(here.section, here.id, list) : null;
  };

  const share = async () => {
    const url = currentLink();
    const result = url ? await shareUrl(document.title, url) : 'failed';
    if (result === 'cancelled' || result === 'shared') return;
    notify(result === 'copied' ? 'Link copied' : 'Couldn’t share settings');
  };

  // Keep a mount point for lesson detection without rendering controls in standalone demos.
  if (!visible) return <div ref={ref} hidden data-demo-share />;

  return (
    <div ref={ref} data-demo-share className="flex flex-wrap items-center justify-end gap-x-3 border-t px-4 py-1 text-xs text-muted-foreground">
      <a className="mr-auto inline-flex min-h-10 items-center hover:underline" target="_blank" rel="noreferrer"
        href={problemReportUrl(getSiteUrl() + window.location.pathname)}
        onClick={event => {
          const link = currentLink();
          event.currentTarget.href = problemReportUrl(link ?? getSiteUrl() + window.location.pathname);
        }}>
        Report on GitHub
      </a>
      <span role="status">{message}</span>
      {embedId && <EmbedDialog id={embedId} snapshot={() => {
        const list = fields();
        const url = demoLink(0, embedSignature(list), list);
        return url ? new URL(url).hash : '';
      }} />}
      <button type="button" onClick={share} className="inline-flex shrink-0 min-h-10 items-center gap-2 rounded-md px-2 font-medium hover:bg-muted hover:text-module focus-visible:outline-module">
        {message === 'Link copied' ? <Check size={15} /> : <Share2 size={15} />}
        Share settings
      </button>
    </div>
  );
}
