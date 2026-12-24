'use client';

import { lazy, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { trackEmbedFrame } from '@/lib/analytics';
import { ArrowUpRight } from 'lucide-react';
import { DemoIdentity } from '@/components/shared/DemoSlot';
import { loaders } from '@/lib/generated-embeds/loaders';
import { embedInfo, isEmbedId } from '@/lib/share/embeds';
import { models } from './models';

export function Viewer({ id, children }: { id: string; children?: ReactNode }) {
  const [controls, setControls] = useState<boolean | null>(null);
  const { title, module: subject, lesson } = embedInfo(id);
  const [Model] = useState(() =>
    isEmbedId(id)
      ? models[id]
      : lazy(async () => {
          const catalogue = await loaders[subject]();
          return catalogue.models[id]();
        }),
  );
  const viewed = useRef(false);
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
    if (!viewed.current) {
      viewed.current = true;
      trackEmbedFrame('Embed View', id);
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
        <Suspense fallback={<p className="p-4">Loading {title}…</p>}>
          {controls !== null && <DemoIdentity value={id}>{children ?? <Model />}</DemoIdentity>}
        </Suspense>
      </div>
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t px-4 py-3 text-xs">
        <span className="font-semibold tracking-tight">MathAtlas</span>
        <a
          className="inline-flex items-center gap-1 hover:underline"
          href={'/' + subject + '/' + lesson}
          onClick={() => trackEmbedFrame('Embed Lesson Clicked', id)}
          onAuxClick={(event) => {
            if (event.button === 1) trackEmbedFrame('Embed Lesson Clicked', id);
          }}
          target="_blank"
          rel="noopener noreferrer"
        >
          Explore the full lesson <ArrowUpRight size={14} />
        </a>
      </footer>
    </main>
  );
}
