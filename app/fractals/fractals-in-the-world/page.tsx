import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { NarrowRange } from '@/components/Fractals/World/NarrowRange';
import { LungTree } from '@/components/Fractals/World/LungTree';
import { PriceCharts } from '@/components/Fractals/World/PriceCharts';

export default function FractalsInTheWorldPage() {
  return (
    <FractalsPageLayout slug="fractals-in-the-world">
      <PageHeader title="Fractals in the World" theme="teal">
        <p>
          Clouds, lungs, rivers, markets: fractals are said to be everywhere. Nothing made of atoms has detail without end, so the claim can only mean that something looks alike over some range of sizes. How wide is the range, and was it measured?
        </p>
      </PageHeader>

      <DemoSection title="A Fractal That Is Not There" try="Look at the tempting range first, then use all sizes." demo={<NarrowRange />} minHeight={950}>
        <Prose>
          A straight line on logarithmic scales is easy to get over a short range. In 1997 Ofer Malcai, Daniel Lidar, Ofer Biham and David Avnir surveyed the fractal dimensions reported from experiments in the Physical Review journals. Typically the data covered between half a power of ten and two. Work by the same group showed that scattered shapes with
          no fractal structure, such as these discs, give good straight lines over a range that wide.
        </Prose>
        <Prose>
          That does not make such measurements worthless. A fitted power can be a useful summary of how something changes between one size and another. It is no evidence of endless structure. When you read a fractal dimension, ask over which sizes it was fitted.
        </Prose>
      </DemoSection>

      <DemoSection title="The Lung" try="Follow the airways from the windpipe to the last sacs." demo={<LungTree />} minHeight={900}>
        <Prose>
          The windpipe splits in two, each branch splits again, and so on about 23 times. If each airway is narrower than its parent by the cube root of 2, about 1.26, the tree looks alike at every generation. Why that number? An argument by Cecil Murray from 1926, made for blood vessels, gives one answer.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Murray’s law"
          statement={<>Suppose a pipe of radius r costs effort to pump through and effort to keep filled. If its radius is chosen to make the total least, the flow is proportional to r³. So when a pipe splits in two, r³ = r<sub>1</sub>³ + r<sub>2</sub>³.</>}
        >
          <p>
            For smooth flow Q through a pipe of length L, the power needed for pumping is a constant times Q²L/r<sup>4</sup> (Poiseuille’s law). The upkeep of what fills the pipe grows with its volume, a constant times r²L. Per unit of length the total is
          </p>
          <Formula>P(r) = a Q² / r<sup>4</sup> + b r².</Formula>
          <p>
            Setting the derivative −4aQ²/r<sup>5</sup> + 2br to zero gives r<sup>6</sup> = (2a/b) Q², so Q is proportional to r³. What flows in flows out, Q = Q<sub>1</sub> + Q<sub>2</sub>, and the law follows. For two equal branches r<sub>1</sub> = r / 2<sup>1/3</sup>.
          </p>
        </TheoremProof>
        <Prose>
          The assumptions are only roughly met in a lung: in the windpipe the air swirls, and at the far end it hardly flows. The rule gets the overall narrowing about right down to the fifteenth splitting or so, though not each step. What the tree achieves is plain from the last number: the windpipe has a cross-section of about 2.5 square centimetres, and
          the last airways together have more than a square metre. The wall they share with the blood is larger still.
        </Prose>
      </DemoSection>

      <DemoSection title="Price Charts" try="Compare the three charts, then switch to daily moves." demo={<PriceCharts />} minHeight={950}>
        <Prose>
          In the early 1960s Benoit Mandelbrot studied cotton prices and noticed two things. Charts of days, months and years look alike, and large jumps are far too common for the bell curve. The first is weak evidence of anything, as the coin tosses show. The second has held up in market after
          market, together with a third: calm days and wild days come in clusters.
        </Prose>
        <Prose>
          None of this predicts the next price. For what large jumps do to an investor who borrows, see <ModuleLink href="/finance/fat-tails-and-leverage">Fat Tails and Leverage</ModuleLink>.
        </Prose>
        <DeepDive title="Some famous claims, checked" accentColor="teal">
          <p>
            <strong>The nautilus shell is a golden spiral.</strong> No. It is close to a logarithmic spiral, which does look the same when magnified. But Clement Falbo measured shells in a museum collection and reported in 2005 that their proportions were nearer 4 to 3 than the golden ratio, 1.618.
          </p>
          <p>
            <strong>A fractal dimension can tell a real Jackson Pollock from a fake.</strong> Disputed. The method was proposed by Richard Taylor and others in 1999. In 2006 Katherine Jones-Smith and Harsh Mathur replied in Nature that the paintings cover too small a range of sizes to be called fractal, and that simple
            sketches of their own passed the published test. Taylor’s group rejected the criticism in the same issue.
          </p>
          <p>
            <strong>Fractal antennas work better because they are fractal.</strong> Folding a long wire into a small space can make a compact antenna that works on several bands. Engineers who compared shapes found that other foldings of the same size do about as well.
          </p>
          <p>
            <strong>Lightning is a fractal.</strong> Partly. The branching sparks that spread over an insulating plate in the laboratory gave a dimension near 1.7 in 1984, close to that of <LessonLink slug="random-fractals">clusters grown by wandering particles</LessonLink>, and a simple model of the electric field gives the same. That is
            one of the better cases, because the measurement comes with a mechanism.
          </p>
          <p>
            <strong>Coastlines are fractals.</strong> Over the range that maps cover, many are well described by one, and others are not. See <LessonLink slug="how-long-is-a-coastline">How Long Is a Coastline?</LessonLink>, where you can fit them yourself.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Real things are fractal only between a smallest and a largest size, and that range should be stated.</li>
          <li>Over one power of ten, shapes with no fractal structure can give an excellent straight line.</li>
          <li>The lung branches about 23 times. A simple rule gives the overall narrowing of its larger airways, and there is a reason for the rule.</li>
          <li>Price charts look alike at all scales, and so do coin tosses. The large jumps and the storms are what sets real prices apart.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="measuring-roughness">Measuring Roughness</LessonLink> for how a dimension is fitted, <ModuleLink href="/economic-geography/zipfs-law">Zipf’s Law</ModuleLink> for a power law in city sizes, and <ModuleLink href="/statistics">Statistics</ModuleLink> for judging a fit.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
