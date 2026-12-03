import type { Metadata } from 'next';
import { moduleLayout } from '@/lib/module-layout';

// Unlisted while it is being built: reachable by URL, but kept out of search engines.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Applies the Economics Atlas feature flag to every page under /economics.
export default moduleLayout('economics');
