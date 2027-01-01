import type { Metadata } from 'next';
import { KakeyaRoom } from '@/components/KakeyaConjecture/Room/KakeyaRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { KakeyaIcon } from '@/components/shared/ModuleIcons';
import { KAKEYA_CONJECTURE_PAGES } from '@/lib/kakeya-conjecture-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('kakeya-conjecture'),
  description:
    'Rotate a needle through every direction and measure the area it sweeps. Explore how a set can contain a segment in every direction yet have zero area.',
  keywords: [
    'Kakeya conjecture',
    'Kakeya needle problem',
    'Besicovitch set',
    'Kakeya set',
    'Perron tree',
    'Pál triangle',
    'deltoid',
    'Pál join',
    'Hausdorff dimension',
    'Minkowski dimension',
    'box-counting dimension',
    'Kakeya maximal function',
    'Córdoba',
    'Wolff hairbrush',
    'Bourgain sums and differences',
    'finite field Kakeya',
    'Dvir polynomial method',
    'joints problem',
    'cap set',
    'ball multiplier',
    'Fefferman',
    'restriction conjecture',
    'Bochner–Riesz',
    'Nikodym set',
    'Furstenberg set',
    'sticky Kakeya',
    'Hong Wang',
    'Joshua Zahl',
  ],
  ...moduleShareMetadata('kakeya-conjecture'),
};

export default function KakeyaConjectureOverview() {
  return (
    <ModuleOverviewLayout
      name="The Kakeya Conjecture"
      route="/kakeya-conjecture"
      accentColor="fuchsia"
      icon={<KakeyaIcon size={64} />}
      pages={KAKEYA_CONJECTURE_PAGES}
      room={<KakeyaRoom />}
    >
      <p className="text-lg text-foreground/80">
        In 1917 Sōichi Kakeya asked for the smallest region in which a needle can be turned completely around. Besicovitch showed that there is no smallest: the
        area can be as small as you like, and a set containing a unit segment in every direction can have no area at all. Yet such sets still seem to fill
        space in another sense. The Kakeya conjecture says they have full dimension, and it turns out to sit underneath some of the hardest questions in Fourier
        analysis. It is proved in the plane (1971) and, since Hong Wang and Joshua Zahl’s 2025 proof, in three dimensions. Here every construction is computed
        live, across <strong>{demoCount(getModule('kakeya-conjecture'))} interactive demonstrations</strong>: needles turning in discs, deltoids and triangles,
        Perron trees measured by exact polygon unions, Pál joins, box-counting dimension, overlapping tubes and the maximal function, bushes and hairbrushes,
        Kakeya sets over finite fields and Dvir’s polynomial proof, the ball multiplier, Nikodym and Furstenberg sets, sticky tube families in three dimensions,
        and a dated status board.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/frontier-geometry">Frontier Geometry</ModuleLink> for a shorter first look at the needle problem,{' '}
        <ModuleLink href="/fractals">Fractals</ModuleLink> for dimension and self-similar sets,{' '}
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink> for sets of measure zero and Hausdorff measure,{' '}
        <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for limits and the integrals behind area,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for the transforms behind the ball multiplier,{' '}
        <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for finite fields and polynomials, and{' '}
        <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for the counting behind the polynomial method.
      </p>
    </ModuleOverviewLayout>
  );
}
