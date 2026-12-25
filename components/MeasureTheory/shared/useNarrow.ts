'use client';

import { useEffect, useState } from 'react';

/** Whether the window is as narrow as a phone, for demos that stack their pictures there. */
export function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
  useEffect(() => {
    const read = () => setNarrow(window.innerWidth < 640);
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  return narrow;
}
