'use client';

import React from 'react';
import { LazyMount } from '@/components/shared/LazyMount';

/**
 * Renders its children only in the browser. Some demos print differences at
 * the level of rounding error (10⁻¹⁵ or so); the server's and the browser's
 * arithmetic can disagree in the last digit, which React reports as a
 * hydration mismatch. Those demos are wrapped in this.
 *
 * The children also wait until they are near the viewport, so the demos
 * further down a lesson do not slow its first load.
 */
export function ClientOnly({ children, minHeight = 480 }: { children: React.ReactNode; minHeight?: number }) {
  return <LazyMount minHeight={minHeight}>{children}</LazyMount>;
}
