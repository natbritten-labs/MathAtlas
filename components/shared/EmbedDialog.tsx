'use client';

import { useRef, useState } from 'react';
import { CodeXml, Copy, X } from 'lucide-react';
import { trackEmbedAction } from '@/lib/analytics';
import { getSiteUrl } from '@/lib/site-url';
import { embedInfo, embedCode, embedPath } from '@/lib/share/embeds';

export function EmbedDialog({ id, snapshot }: { id: string; snapshot: () => string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const output = useRef<HTMLTextAreaElement>(null);
  const [theme, setTheme] = useState('auto');
  const [hasPanel, setHasPanel] = useState(true);
  const [controls, setControls] = useState(true);
  const [current, setCurrent] = useState(true);
  const [hash, setHash] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const path = embedPath(id, theme, !hasPanel || controls, current && hash ? hash : '');
  const code = embedCode(id, getSiteUrl() + path, !hasPanel || controls);
  const preview = path.replace('?', '?preview=1&');
  const title = embedInfo(id).title;
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      output.current?.select();
      setStatus('Select and copy the code above');
      return;
    }
    setStatus('Code copied');
    trackEmbedAction('Embed Code Copied', id);
  }
  return (
    <>
      <button
        data-embed-action
        type="button"
        className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 font-medium hover:bg-muted hover:text-module"
        onClick={() => {
          const root = dialog.current?.closest('[data-demo-slot]');
          setHasPanel(!root || !!root.querySelector('[data-demo-controls]'));
          setHash(snapshot());
          setStatus('');
          if (dialog.current) {
            dialog.current.showModal();
            trackEmbedAction('Embed Dialog Opened', id);
          }
        }}
      >
        <CodeXml size={16} /> Embed
      </button>
      <dialog
        data-embed-action
        ref={dialog}
        aria-label={'Embed ' + title}
        onClose={() => setHash(null)}
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(94vw,42rem)] rounded-2xl border bg-card p-5 text-sm text-card-foreground shadow-xl backdrop:bg-black/65"
      >
        {hash !== null && (
          <div className="grid gap-4" onChange={() => setStatus('')}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Embed {title}</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => dialog.current?.close()}
                className="rounded-md p-2 hover:bg-muted"
              >
                <X size={18} />
              </button>
            </div>
            <iframe
              key={preview}
              title={title + ' preview'}
              src={preview}
              className="h-[min(42dvh,25rem)] w-full rounded-xl border"
            />
            <div className="flex flex-wrap items-center gap-4">
              <label>
                Theme{' '}
                <select
                  className="rounded-md border bg-background p-2"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                >
                  <option value="auto">Automatic</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
              {hasPanel && (
                <label>
                  <input type="checkbox" checked={controls} onChange={(e) => setControls(e.target.checked)} /> Show
                  controls
                </label>
              )}
              {hash && (
                <label>
                  <input type="checkbox" checked={current} onChange={(e) => setCurrent(e.target.checked)} /> Use
                  current settings
                </label>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {hash
                ? 'Only shareable settings are captured when you open this dialog.'
                : 'This demo starts with its default settings.'}{' '}
              Changes in the preview are temporary.
            </p>
            <textarea
              ref={output}
              aria-label="Embed code"
              readOnly
              rows={3}
              onFocus={(e) => e.target.select()}
              value={code}
              className="w-full resize-none rounded-lg border bg-background p-3 font-mono text-xs"
            />
            <div className="flex items-center justify-between gap-3">
              <span role="status">{status}</span>
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
              >
                <Copy size={16} />
                Copy embed code
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
