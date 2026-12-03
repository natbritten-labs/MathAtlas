'use client';

import dynamic from 'next/dynamic';

/**
 * Client-only wrapper for AtlasGraph. The graph uses ResizeObserver and D3
 * imperative DOM updates that have no value during SSR, so we skip the
 * server render entirely and show a placeholder until the JS bundle loads.
 */
export const AtlasGraphLoader = dynamic(
  () => import('./AtlasGraph').then((m) => ({ default: m.AtlasGraph })),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-screen bg-gray-950 animate-pulse" />
    ),
  }
);
