import type { Metadata } from 'next';
import { AtlasHomePage } from '@/components/home/AtlasHomePage';
import { SITE_DESCRIPTION, siteShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'Interactive Math Learning | MathAtlas',
  description: SITE_DESCRIPTION,
  ...siteShareMetadata(),
};

export default function HomePage() {
  return <AtlasHomePage atlas="math" />;
}
