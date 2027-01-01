import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FermatRoom } from '@/components/Fermat/Room/FermatRoom';
import { FermatIcon } from '@/components/shared/ModuleIcons';
import { FERMAT_PAGES } from '@/lib/fermats-last-theorem-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('fermats-last-theorem'),
  description:
    'Follow Fermat’s Last Theorem from right triangles to Wiles. Scan powers for near misses, step down an infinite descent and build the Frey curve.',
  keywords: [
    'Fermat’s Last Theorem',
    'Pythagorean triples',
    'infinite descent',
    'Sophie Germain',
    'Eisenstein integers',
    'Lamé',
    'Kummer',
    'regular primes',
    'Bernoulli numbers',
    'Schur’s theorem',
    'Faltings’s theorem',
    'modularity theorem',
    'Taniyama–Shimura',
    'Frey curve',
    'Ribet’s theorem',
    'level lowering',
    'Andrew Wiles',
    'Richard Taylor',
    'Beal conjecture',
    'Lean proof of Fermat’s Last Theorem',
  ],
  ...moduleShareMetadata('fermats-last-theorem'),
};

export default function FermatOverview() {
  return (
    <ModuleOverviewLayout name="Fermat’s Last Theorem" route="/fermats-last-theorem" accentColor="emerald" icon={<FermatIcon size={64} />} pages={FERMAT_PAGES} room={<FermatRoom />}>
      <p className="text-lg text-foreground/80">
        Nine plus sixteen is twenty-five: two squares can add to a square. Pierre de Fermat wrote in the margin of a book that nothing like it happens for cubes, or for any
        higher power, and that he had a proof the margin was too small to hold. No such proof was ever found among his papers. The first complete one was published in 1995,
        by Andrew Wiles with help from Richard Taylor, and it goes by way of elliptic curves and modular forms, which nobody in Fermat’s century had heard of. Here the whole
        route is computed live, across <strong>{demoCount(getModule('fermats-last-theorem'))} interactive demonstrations</strong>: near misses in exact arithmetic, Fermat’s
        descent, factoring with cube roots of one, Sophie Germain’s auxiliary primes, Schur’s colourings, Kummer’s regular primes, rational points on curves, the matching of
        elliptic curves with modular forms, the Frey curve and its vanishing level, and a small checker for proofs. A search never proves the theorem, and the lessons say which
        steps are computed and which are published theorems being quoted.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/abc-conjecture">abc Conjecture</ModuleLink> for a much shorter route to large exponents,{' '}
        <ModuleLink href="/langlands-program">The Langlands Program</ModuleLink> for the theory that modularity belongs to,{' '}
        <ModuleLink href="/birch-swinnerton-dyer">Birch and Swinnerton-Dyer</ModuleLink> for rational points on elliptic curves,{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for primes and remainders,{' '}
        <ModuleLink href="/geometry">Geometry and Trigonometry</ModuleLink> for Pythagoras’s theorem, and <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for contradiction and
        well-ordering.
      </p>
    </ModuleOverviewLayout>
  );
}
