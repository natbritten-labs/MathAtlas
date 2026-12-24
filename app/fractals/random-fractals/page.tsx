import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { BrownianZoom } from '@/components/Fractals/Random/BrownianZoom';
import { Mountains } from '@/components/Fractals/Random/Mountains';
import { FrostGrowth } from '@/components/Fractals/Random/FrostGrowth';
import { Percolation } from '@/components/Fractals/Random/Percolation';

export default function RandomFractalsPage() {
  return (
    <FractalsPageLayout slug="random-fractals">
      <PageHeader title="Random Fractals" theme="teal">
        <p>
          No two snowflakes, coastlines or clouds are copies of each other, and none contains an exact copy of itself. They can still be alike at every scale in a weaker sense: a magnified part has the same statistics as the whole. Chance is good at making such things.
        </p>
      </PageHeader>

      <DemoSection title="A Path With No Speed" try="Magnify the amber stretch, one step at a time." demo={<BrownianZoom />} minHeight={760}>
        <Prose>
          In 1827 the botanist Robert Brown watched tiny grains from pollen jitter in water. The mathematical version adds up independent random steps, and lets the steps become ever smaller and more numerous. After a time t the path is typically √t away from its start. So in a
          quarter of the time it covers half the distance, and a quarter of the path, doubled in size, is again a Brownian path.
        </Prose>
        <Formula>mean of (distance)² ∝ time</Formula>
        <Prose>
          This is why it has no speed. Distance over time is about 1/√t, which grows without limit as t shrinks. The path is continuous everywhere and has a direction nowhere. Its Hausdorff dimension in the plane is 2, though it covers no area.
        </Prose>
      </DemoSection>

      <DemoSection title="Mountains From Halving" try="Turn the smoothness down and up, then raise the sea." demo={<Mountains />} minHeight={860}>
        <Prose>
          Start with four corners. Set the middle to their average plus a random shift. Do the same for each smaller square, with smaller shifts. How fast the shifts shrink is set by one number H: each halving of the distance multiplies them by 2<sup>−H</sup>. Alain Fournier, Don Fussell and Loren
          Carpenter published the method in 1982, and Carpenter’s mountains had already flown past in a short film of 1980.
        </Prose>
        <Prose>
          The surface has dimension 3 − H in the limit, and its shorelines have dimension 2 − H. The method is quick and not quite right. It leaves faint creases along the lines of the grid, and over the shortest distances the ground comes out a little rougher than the dial says. Real mountains are also shaped by water, which carves valleys that join and lead
          downhill. These do not.
        </Prose>
      </DemoSection>

      <DemoSection title="Growing Like Frost" try="Let it grow, then lower the chance of sticking." demo={<FrostGrowth />} minHeight={900}>
        <Prose>
          One particle sits still. Another wanders in from far away and stops when it touches. Then the next. Thomas Witten and Leonard Sander described this in 1981 under the name <strong>diffusion-limited aggregation</strong>. Similar shapes form when metal is deposited from a solution, when a spark spreads over glass, and in some mineral stains on rock.
        </Prose>
        <Prose>
          The rule is as simple as any in this module, and very little about it is proved. The dimension of about 1.71 comes from simulations. Harry Kesten proved in 1987 that it is at least 1.5, if it exists. No upper limit below 2 has been proved, as far as we know. On this square
          grid very large clusters slowly turn into a cross, because the grid has favourite directions.
        </Prose>
      </DemoSection>

      <DemoSection title="The Moment It Leaks" try="Open more cells slowly, from 50% to 65%." demo={<Percolation />} minHeight={920}>
        <Prose>
          Each cell of a sheet is open with chance p, on its own. Water passes between open cells that share a side. On a very large sheet the change is abrupt: below a threshold it never gets across, above it always does. For squares the threshold is about 0.592746. It is known only from
          computation, and nobody has a formula. What is easy to prove is that there is one, and that it is not near 0.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Broadbent and Hammersley, 1957"
          statement="If fewer than one cell in three is open, then on an endless sheet water starting from a given cell reaches only finitely many cells, with probability 1."
        >
          <p>
            If the water got infinitely far, there would be open paths of every length n from the given cell that never revisit a cell. Count the possible paths: 4 choices for the first step and at most 3 for each step after it, so no more than 4 · 3<sup>n−1</sup>. Each one is open
            with probability at most p<sup>n</sup>. So the chance that any of them is open is at most
          </p>
          <Formula>4 · 3ⁿ⁻¹ · pⁿ = (4/3)(3p)ⁿ,</Formula>
          <p>which goes to 0 as n grows when 3p is below 1. The chance of getting infinitely far is smaller than all of these numbers, so it is 0.</p>
        </TheoremProof>
        <DeepDive title="At the threshold itself" accentColor="teal">
          <p>
            Right at the threshold the clusters have every size, and the largest is a fractal. Its dimension is 91/48, about 1.896. For cells shaped like hexagons this is a theorem, from work of Stanislav Smirnov, Gregory Lawler, Oded Schramm and Wendelin Werner around 2001, and the threshold there is exactly 1/2. For squares the same dimension is expected and
            simulations agree, but it is unproved.
          </p>
          <p>
            That a number like 91/48 should not depend on the shape of the cells is called universality. <LessonLink slug="bifurcation">Feigenbaum’s constant</LessonLink> is another case of it.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Random fractals repeat their statistics from scale to scale, and never an exact shape.</li>
          <li>A Brownian path covers distance like the square root of time, so it has no speed at any moment.</li>
          <li>One number sets the roughness of a computed landscape. It does not know about rivers.</li>
          <li>Fractals often appear at a tipping point, such as the moment a porous sheet starts to leak.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/probability">Probability</ModuleLink> for random walks, <LessonLink slug="how-long-is-a-coastline">How Long Is a Coastline?</LessonLink> for a measured one, and <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for other sudden changes.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
