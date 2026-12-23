'use client';

import { Suspense, useEffect, useState } from 'react';
import { track } from '@vercel/analytics';
import { ArrowUpRight } from 'lucide-react';
import { embeds, type EmbedId } from '@/lib/share/embeds';
import { models } from './models';

export function Viewer({ id }: { id: EmbedId }) {
  const [controls, setControls] = useState<boolean | null>(null);
  const { title, module: subject, lesson } = embeds[id];
  const Model = models[id];
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const theme = params.get('theme');
    const media = matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const original = root.classList.contains('dark');
    const sync = () => root.classList.toggle('dark', theme === 'dark' || (theme !== 'light' && media.matches));
    sync();
    media.addEventListener('change', sync);
    setControls(params.get('controls') !== '0');
    if (window.parent !== window && !params.has('preview')) {
      let host = 'unknown';
      try {
        host = new URL(document.referrer).hostname || host;
      } catch {
        /* omitted by host */
      }
      track('Embed View', { demo: id, host });
    }
    return () => {
      media.removeEventListener('change', sync);
      root.classList.toggle('dark', original);
    };
  }, [id]);
  return (
    <main data-accent="blue" className="flex h-dvh flex-col bg-background text-foreground">
      <div
        data-embed-view={id}
        className={
          'min-h-0 flex-1 overflow-auto overscroll-contain ' + (controls ? '' : '[&_[data-demo-controls]]:hidden')
        }
      >
        <Suspense fallback={<p className="p-4">Loading {title}…</p>}>{controls !== null && <Model />}</Suspense>
      </div>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t px-4 py-3 text-xs">
        <span className="font-semibold tracking-tight">MathAtlas</span>
        <a
          className="inline-flex items-center gap-1 hover:underline"
          href={'/' + subject + '/' + lesson}
          target="_blank"
          rel="noopener noreferrer"
        >
          Explore the full lesson <ArrowUpRight size={14} />
        </a>
      </footer>
    </main>
  );
}
