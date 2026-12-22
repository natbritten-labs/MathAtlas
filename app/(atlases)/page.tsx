import type { Metadata } from 'next';
import { AtlasHomePage } from '@/components/home/AtlasHomePage';
import { SITE_DESCRIPTION, siteShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: 'MathAtlas | Interactive Math Demos and Lessons',
  description: SITE_DESCRIPTION,
  ...siteShareMetadata(),
};

export default function HomePage() {
  return <AtlasHomePage atlas="math" />;
}
