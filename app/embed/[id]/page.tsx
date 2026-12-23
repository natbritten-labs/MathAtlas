import { notFound } from 'next/navigation';
import { isModuleEnabled } from '@/lib/feature-flags';
import { embeds, isEmbedId } from '@/lib/share/embeds';
import { Viewer } from './Viewer';

export const metadata = { robots: { index: false, follow: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(embeds).map((id) => ({ id }));
}
export default async function EmbedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isEmbedId(id) || !isModuleEnabled(embeds[id].module)) notFound();
  return <Viewer id={id} />;
}
