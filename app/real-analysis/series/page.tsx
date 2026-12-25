import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { GeometricSeriesExplorer } from '@/components/RealAnalysis/Series/GeometricSeriesExplorer';
import { HarmonicVsPSeries } from '@/components/RealAnalysis/Series/HarmonicVsPSeries';
import { LeaningTower } from '@/components/RealAnalysis/Series/LeaningTower';
import { ConvergenceTestLab } from '@/components/RealAnalysis/Series/ConvergenceTestLab';

export default function SeriesPage() {
  return (
    <RealAnalysisPageLayout slug="series">
      <Opening title="Infinite Series">
        Nobody can add infinitely many numbers. What we can do is add the first n of them and ask where these sums are going. That turns every question about a series into a question about a sequence, and gives some very small numbers a surprising amount of power.
      </Opening>

      <Part
        title="A Series With a Shape"
        intro={<>In 1 + r + r<sup>2</sup> + r<sup>3</sup> + … every term is r times the one before. Drag r anywhere in the plane: multiplying by it turns and shrinks a step.</>}
        demo={<GeometricSeriesExplorer />}
        minHeight={900}
      >
        <Fact name="geometric series">1 + r + r<sup>2</sup> + … = 1/(1 − r) if |r| &lt; 1. If |r| ≥ 1, the series diverges.</Fact>
        <Prose>The plane here is that of the complex numbers. For real r the whole figure lies flat on the horizontal axis, folding back on itself when r is negative.</Prose>
      </Part>

      <Part
        title="Halves for Ever"
        intro={<>The terms 1/n<sup>p</sup> are gathered in runs of 1, 2, 4, 8, … terms, and each run is stacked into a bar. Drag the second cap to change p. Then ask for a total and see how many terms it takes.</>}
        demo={<HarmonicVsPSeries />}
        minHeight={850}
      >
        <Proved kind="Theorem" name="Nicole Oresme, around 1350" statement={<>The harmonic series 1 + 1/2 + 1/3 + 1/4 + … diverges.</>}>
          <p>The two terms 1/3 and 1/4 are both at least 1/4, so they add up to at least 1/2. The four terms from 1/5 to 1/8 are all at least 1/8, so again at least 1/2. The next eight are at least 1/16 each, and so on. The series contains infinitely many groups worth 1/2 or more, so its sums pass every bound.</p>
        </Proved>
        <Prose>The same grouping settles 1/n<sup>p</sup> for every p. Replace each term of a run by the first and largest one: the totals form a geometric series with ratio 2<sup>1−p</sup>, which is below 1 exactly when p &gt; 1.</Prose>
      </Part>

      <Part
        title="How Far Can a Tower Lean?"
        intro={<>Stack equal blocks over the edge of a table, one on each level. Drag them out, and see which joint gives way. Could the top block be entirely past the edge?</>}
        demo={<LeaningTower />}
        minHeight={950}
      >
        <Drawer title="Why 1/2, 1/4, 1/6, 1/8, …">
          <p>Build from the top. The top block balances with half its length over the next one. Suppose the top k blocks are balanced exactly on the edge of the block below them. Their common centre is above that edge, and the new block’s own centre is half a length further back.</p>
          <p>So for all k + 1 blocks together the centre is 1/(k + 1) of a half length behind the edge. That is how far the new block may stick out: 1/(2(k + 1)). Add these up and you get half of the harmonic series.</p>
          <p>If several blocks are allowed on one level, some can act as counterweights and far fewer are needed. Mike Paterson and Uri Zwick found such stacks in which the reach grows like the cube root of the number of blocks, and not merely like its logarithm.</p>
        </Drawer>
      </Part>

      <Part
        title="The Test Lab"
        intro={<>Type the n-th term of a series. Several tests look at it, each by its own rule. A test may prove something, or have nothing to say.</>}
        demo={<ConvergenceTestLab />}
        minHeight={950}
      >
        <Prose>The verdicts are not read off the picture. The size of the n-th term is split into a power of a constant, a power of n, a power of ln n and a rest, and the rest is bounded for all large n at once. Compare 1/(n ln n) with 1/(n (ln n)<sup>2</sup>): the pictures look much alike, and one diverges while the other converges.</Prose>
      </Part>

      <Closing
        points={[
          <>The sum of a series is the limit of its partial sums, and nothing else.</>,
          <>The geometric series contains a copy of itself, and that gives 1/(1 − r).</>,
          <>Terms that shrink to 0 are not enough. The harmonic series passes every bound, and a tower of blocks can lean out as far as you like.</>,
          <>Pictures of partial sums can’t tell slow divergence from convergence. Proofs can.</>,
        ]}
      >
        <LessonLink slug="rearranging-infinity">Rearranging Infinity</LessonLink> for what happens when you change the order, <ModuleLink href="/integral-calculus/sequences-and-series">Sequences and Series</ModuleLink> for calculating with them, and <ModuleLink href="/number-theory/zeta-function">The Zeta Function</ModuleLink> for the series 1/n<sup>p</sup> as a function of p.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
