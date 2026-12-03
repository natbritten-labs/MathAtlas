'use client';

import React, { useEffect, useState } from 'react';

/**
 * Renders its children only in the browser. Some demos print differences at
 * the level of rounding error (10⁻¹⁵ or so); the server's and the browser's
 * arithmetic can disagree in the last digit, which React reports as a
 * hydration mismatch. Those demos are wrapped in this.
 */
export function ClientOnly({ children, minHeight = 480 }: { children: React.ReactNode; minHeight?: number }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div style={{ minHeight }} aria-hidden="true" />;
  return <>{children}</>;
}
