import type { Metadata } from 'next';
import { AtlasGraphLoader } from '@/components/Atlas/AtlasGraphLoader';
import { ATLAS_EDGES, getAtlasNodes } from '@/lib/atlas-graph';
import { SHARE_IMAGE_SIZE, shareImagePath } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'The Atlas | MathAtlas',
  description:
    'A force-directed map of every MathAtlas module and the connections between them.',
  openGraph: {
    title: 'The MathAtlas — a graph of every module and its connections',
    description:
      'Every MathAtlas module is a node; every "see also" link is an edge.',
    type: 'website',
    siteName: 'MathAtlas',
    url: '/atlas',
    images: [{ url: shareImagePath(), ...SHARE_IMAGE_SIZE, alt: 'MathAtlas' }],
  },
  alternates: { canonical: '/atlas' },
};

export default function AtlasPage() {
  return <AtlasGraphLoader nodes={getAtlasNodes()} edges={ATLAS_EDGES} />;
}
