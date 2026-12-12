import { AtlasHomePage } from '@/components/home/AtlasHomePage';
import { atlasMetadata } from '@/lib/share/metadata';

export const metadata = atlasMetadata('economics');

export default function AtlasPage() {
  return <AtlasHomePage atlas="economics" />;
}
