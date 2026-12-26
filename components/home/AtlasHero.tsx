'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import ParticleBackgroundWrapper from '@/components/shared/ParticleBackgroundWrapper';
import { GitHubMark } from '@/components/shared/GitHubMark';
import { YouTubeMark } from '@/components/shared/YouTubeMark';
import { ATLASES, atlasForPath, getAtlas, type AtlasId } from '@/lib/atlases';
import { SOURCE_URL, YOUTUBE_URL } from '@/lib/site-url';
import { AtlasGlobe, type GlobeDot } from './AtlasGlobe';

// useLayoutEffect warns during server rendering; the width is only measured in the browser
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const iconLink =
  'rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const atlasIndex = (id: AtlasId) => ATLASES.findIndex((atlas) => atlas.id === id);

/** "Math" for MathAtlas; the sister atlases are two words, so their name carries the space */
function titleWord(id: AtlasId): string {
  return id === 'math' ? 'Math' : `${getAtlas(id).name} `;
}

/**
 * The atlas name in the title. On a change the old name rolls out and the new
 * one rolls in, like an odometer, while the box eases to the new width.
 * Only the current name is in the page text; the outgoing one is aria-hidden.
 */
function RollingWord({ atlas }: { atlas: AtlasId }) {
  const [words, setWords] = useState({ current: atlas, previous: null as AtlasId | null, roll: 1, key: 0 });
  const [width, setWidth] = useState<number>();
  const currentRef = useRef<HTMLSpanElement>(null);

  if (atlas !== words.current) {
    setWords({
      current: atlas,
      previous: words.current,
      roll: atlasIndex(atlas) > atlasIndex(words.current) ? 1 : -1,
      key: words.key + 1,
    });
  }

  useIsomorphicLayoutEffect(() => {
    const el = currentRef.current;
    if (!el) return;
    const measure = () => setWidth(el.offsetWidth);
    measure();
    // Fonts loading or the breakpoint changing the font size both change the width
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [words.current]);

  useEffect(() => {
    if (!words.previous) return;
    const timer = window.setTimeout(() => setWords((w) => ({ ...w, previous: null })), 600);
    return () => window.clearTimeout(timer);
  }, [words.key, words.previous]);

  const style = { '--roll': words.roll } as React.CSSProperties;
  return (
    <span
      className="relative inline-grid overflow-hidden transition-[width] duration-500 ease-[cubic-bezier(0.6,0,0.2,1)] motion-reduce:transition-none"
      style={{ width }}
    >
      {words.previous && (
        <span
          key={`out-${words.key}`}
          aria-hidden
          className="animate-atlas-word-out col-start-1 row-start-1 w-max whitespace-nowrap"
          style={{ ...style, color: getAtlas(words.previous).color }}
        >
          {titleWord(words.previous)}
        </span>
      )}
      <span
        key={`in-${words.key}`}
        ref={currentRef}
        className={`col-start-1 row-start-1 w-max whitespace-nowrap ${words.key ? 'animate-atlas-word-in' : ''}`}
        style={{ ...style, color: getAtlas(words.current).color }}
      >
        {titleWord(words.current)}
      </span>
    </span>
  );
}

/**
 * The hero shared by the four atlas homepages. It lives in their layout, so
 * moving between atlases keeps it mounted: the globe turns, the title rolls
 * and the particles re-form instead of the page reloading.
 */
export function AtlasHero({ dots }: { dots: readonly GlobeDot[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const routeAtlas = atlasForPath(pathname)?.id ?? 'math';
  // Follow a pick at once, before the new page has loaded
  const [picked, setPicked] = useState<{ atlas: AtlasId; from: string } | null>(null);
  const atlas = picked && picked.from === pathname ? picked.atlas : routeAtlas;
  const long = getAtlas(atlas).name.length > 10;

  const pick = useCallback(
    (next: AtlasId) => {
      setPicked({ atlas: next, from: pathname });
      router.push(getAtlas(next).route, { scroll: false });
    },
    [pathname, router],
  );

  return (
    <section
      className="relative flex min-h-[340px] h-[50vh] max-h-[480px] items-center justify-center overflow-hidden"
      style={{ '--atlas': getAtlas(atlas).color } as React.CSSProperties}
    >
      <ParticleBackgroundWrapper atlas={atlas} />
      <Link
        href="/about"
        className="absolute left-4 top-4 z-20 rounded-md p-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        What is MathAtlas?
      </Link>
      <div className="absolute right-4 top-4 z-20 flex">
        <a href={YOUTUBE_URL} aria-label="MathAtlas on YouTube" title="MathAtlas on YouTube" className={iconLink}>
          <YouTubeMark size={22} />
        </a>
        <a href={SOURCE_URL} aria-label="MathAtlas source on GitHub" title="Source on GitHub" className={iconLink}>
          <GitHubMark size={22} />
        </a>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--atlas)_18%,transparent),transparent_60%)] transition-[background] duration-700"
      />
      <div className="relative z-10 flex flex-col items-center px-4 text-center">
        {/* The globe sits above the title, not beside it, so it stays put as the title changes width */}
        <div data-particle-origin className="flex flex-col items-center gap-3">
          <AtlasGlobe atlas={atlas} dots={dots} onPick={pick} size={64} />
          <h1
            className={`flex items-baseline font-bold tracking-tight text-foreground ${
              long ? 'text-[1.75rem] sm:text-5xl md:text-6xl' : 'text-5xl sm:text-6xl'
            }`}
          >
            <RollingWord atlas={atlas} />
            Atlas
          </h1>
        </div>
        <nav aria-label="Atlases" className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1">
          {ATLASES.map((a) => (
            <Link
              key={a.id}
              href={a.route}
              scroll={false}
              onClick={() => setPicked({ atlas: a.id, from: pathname })}
              aria-current={a.id === atlas ? 'page' : undefined}
              className="border-b-[1.5px] border-transparent py-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:border-[var(--c)] aria-[current=page]:text-[var(--c)]"
              style={{ '--c': a.color } as React.CSSProperties}
            >
              {a.name}
            </Link>
          ))}
        </nav>
      </div>
      {/* Fade the particle field into the page so there is no seam */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
