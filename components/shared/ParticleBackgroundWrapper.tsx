'use client';

import dynamic from 'next/dynamic';
import type { AtlasId } from '@/lib/atlases';

const ParticleBackground = dynamic(() => import('./ParticleBackground'), { ssr: false });

export default function ParticleBackgroundWrapper({ accent, atlas }: { accent?: boolean; atlas?: AtlasId }) {
  return <ParticleBackground accent={accent} atlas={atlas} />;
}
