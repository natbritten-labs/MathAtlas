import Link from 'next/link';
import { FOURTH_DIMENSION_PAGES } from '@/lib/fourth-dimension-config';
import { FourthDimensionPageLayout } from './FourthDimensionPageLayout';
import { Check } from './Check';
import { Lab } from './Lab';

export function ChapterPage({ slug }: { slug: string }) {
  const chapter = FOURTH_DIMENSION_PAGES.find((p) => p.slug === slug)!;
  const next = FOURTH_DIMENSION_PAGES[FOURTH_DIMENSION_PAGES.indexOf(chapter) + 1];
  return (
    <FourthDimensionPageLayout slug={slug}>
      <p className="text-lg leading-relaxed text-foreground/85">{chapter.intro}</p>
      <Lab chapter={chapter} />
      <Check slug={slug} />
      <Link
        className="block font-medium text-module hover:underline"
        href={next ? '/fourth-dimension/' + next.slug : '/fourth-dimension'}
      >
        {next ? 'Next · ' + next.title : 'Return to The Fourth Dimension'} →
      </Link>
    </FourthDimensionPageLayout>
  );
}
