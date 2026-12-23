import { notFound } from 'next/navigation';
import { isModuleEnabled, type FlaggedSection } from '@/lib/feature-flags';
import { embeds, embedInfo, isEmbedId } from '@/lib/share/embeds';
import ids from '@/lib/generated-embeds/ids.json';
import { ATLAS_EDGES, getAtlasNodes } from '@/lib/atlas-graph';
import { RankTheAtlas } from '@/components/LinearAlgebra/PageRank/RankTheAtlas';
import { Viewer } from './Viewer';

const catalogue = new Set(ids);
export const metadata = { robots: { index: false, follow: false } };
// Prebuild the original URLs. Cache the remaining demos on first request.
export function generateStaticParams() {
  return Object.keys(embeds).map((id) => ({ id }));
}
export default async function EmbedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isEmbedId(id) && !catalogue.has(id)) notFound();
  if (!isModuleEnabled(embedInfo(id).module as FlaggedSection)) notFound();
  if (id === 'linear-algebra--markov-and-pagerank--rank-the-atlas') {
    const modules = getAtlasNodes().map(({ id, title }) => ({ id, title }));
    const links = ATLAS_EDGES.map(({ source, target }) => ({ source, target }));
    return (
      <Viewer key={id} id={id}>
        <RankTheAtlas modules={modules} links={links} />
      </Viewer>
    );
  }
  return <Viewer key={id} id={id} />;
}
