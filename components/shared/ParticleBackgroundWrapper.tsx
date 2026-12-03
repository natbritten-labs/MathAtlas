'use client';

import dynamic from 'next/dynamic';

const ParticleBackground = dynamic(() => import('./ParticleBackground'), { ssr: false });

export default function ParticleBackgroundWrapper({ accent }: { accent?: boolean }) {
  return <ParticleBackground accent={accent} />;
}
