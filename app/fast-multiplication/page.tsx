import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FastMultiplicationIcon } from '@/components/shared/ModuleIcons';
import { FastMultiplicationRoom } from '@/components/FastMultiplication/Room/FastMultiplicationRoom';
import { FAST_MULTIPLICATION_PAGES } from '@/lib/fast-multiplication-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('fast-multiplication'),
  description:
    'Race Strassen’s algorithm against the ordinary method, check matrix multiplication schemes exactly, watch a search find them, and follow the exponent ω from 1969 to the 2026 claims of 9/4.',
  keywords: [
    'fast matrix multiplication',
    'matrix multiplication exponent',
    'omega matrix multiplication',
    'Strassen algorithm',
    'Karatsuba algorithm',
    'Toom–Cook',
    'Schönhage–Strassen',
    'bilinear algorithm',
    'tensor rank',
    'border rank',
    'flip graph',
    'AlphaTensor',
    'Coppersmith–Winograd',
    'laser method',
    'Salem–Spencer set',
    'matrix multiplication 9/4',
    'cache blocking',
    'Freivalds algorithm',
    'triangle counting',
  ],
  ...moduleShareMetadata('fast-multiplication'),
};

export default function FastMultiplicationOverview() {
  return (
    <ModuleOverviewLayout
      name="Fast Multiplication"
      route="/fast-multiplication"
      accentColor="rose"
      icon={<FastMultiplicationIcon size={64} />}
      pages={FAST_MULTIPLICATION_PAGES}
      room={<FastMultiplicationRoom />}
    >
      <p className="text-lg text-foreground/80">
        How little work can multiplying take? For numbers, Karatsuba showed in 1960 that the school method is not the end. For matrices, Volker Strassen showed in 1969 that two 2 × 2 matrices can be multiplied with seven products instead of
        eight, and that changes the cost of every large product. Since then the question has been the value of one number, ω: the power of n that multiplying two n × n matrices needs. It was 3 before Strassen. In 2026 two papers from OpenAI,
        with Lean proofs that have been re-checked from outside but not yet refereed, put it at exactly 9/4. Across <strong>{demoCount(getModule('fast-multiplication'))} interactive demonstrations</strong> you can build a scheme of your own, check every published one exactly, walk from eight products to seven by hand,
        watch a search rediscover Strassen’s method, play the tensor game that AlphaTensor learned, take the multiplication tensor apart in 3D, come as close as you like to schemes that cannot exist, race methods on your own machine and follow every record with its source.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <ModuleLink href="/algorithms">Algorithms</ModuleLink> for recurrences and the FFT,{' '}
        <ModuleLink href="/fourier">Fourier</ModuleLink> for convolution as a product,{' '}
        <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for what a matrix product means,{' '}
        <ModuleLink href="/graph-theory">Graph Theory</ModuleLink> for the networks that matrix products count,{' '}
        <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for lower bounds on computation,{' '}
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> for where most of the world’s matrix products are done, and{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for the memory that decides real speed.
      </p>
    </ModuleOverviewLayout>
  );
}
