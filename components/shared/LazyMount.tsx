'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';

/** How far outside the viewport a demo starts to mount, so it is ready by the time it scrolls in. */
const DEFAULT_ROOT_MARGIN = '600px 0px';

/**
 * Mounts its children once they come near the viewport, and keeps them
 * mounted after that. Until then it renders an empty block of `minHeight`,
 * so a demo further down a lesson does not build its 3D scene or start its
 * animation while the page is still loading. The block is also what the
 * server renders, so the children only ever render in the browser.
 *
 * Children loaded with next/dynamic keep the block until their code has
 * arrived, so a demo's script is only fetched once it is needed.
 */
export function LazyMount({
  children,
  minHeight,
  rootMargin = DEFAULT_ROOT_MARGIN,
}: {
  children: React.ReactNode;
  minHeight: number;
  rootMargin?: string;
}) {
  const placeholder = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const element = placeholder.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setMounted(true);
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [rootMargin]);

  if (!mounted) return <div ref={placeholder} style={{ minHeight }} aria-hidden="true" />;
  return <Suspense fallback={<div style={{ minHeight }} aria-hidden="true" />}>{children}</Suspense>;
}
