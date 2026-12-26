import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { CobwebPlot } from '@/components/Fractals/Bifurcation/CobwebPlot';
import { BifurcationDiagram } from '@/components/Fractals/Bifurcation/BifurcationDiagram';
import { FeigenbaumZoom } from '@/components/Fractals/Bifurcation/FeigenbaumZoom';
import { ForcedCycles } from '@/components/Fractals/Bifurcation/ForcedCycles';

export default function BifurcationPage() {
  return (
    <FractalsPageLayout slug="bifurcation">
      <PageHeader title="Bifurcation and Chaos" theme="teal">
        <p>
          Take a number between 0 and 1, multiply it by one minus itself, multiply by r, repeat. For some r the numbers settle down. For others they alternate, or go round in fours or eights, or never repeat at all. One line of arithmetic holds the whole story.
        </p>
      </PageHeader>

      <DemoSection title="Up to the Curve, Across to the Line" try="Go through the five examples, then turn on the second start in the chaotic one." demo={<CobwebPlot />} minHeight={950}>
        <Formula>x → r x (1 − x)</Formula>
        <Prose>
          Read x as the size of an insect population, as a share of the most the land can carry. With few insects the next generation is about r times as large. With many, food runs short. In 1976 the ecologist Robert May asked in the journal Nature for this rule to be taught early,
          so that people would learn that simple systems do not always behave simply.
        </Prose>
        <DeepDive title="What chaos means, and what it does not" accentColor="teal">
          <p>
            Chaos is not randomness. Each value fixes the next one completely. It is also not merely “small differences grow”: under x → 2x small differences grow, and nothing interesting happens. Chaos needs the growth <em>and</em> a bounded space, so that orbits are folded back over one another and in time come
            close to every part of the region they live in.
          </p>
          <p>
            At r = 4 it can be written out. Put x = sin²(πt). Then one step of the map doubles t. In binary, doubling shifts the digits of t one place to the left, so each step brings up the next digit of the starting value. A start known to 20 binary digits tells you
            about 20 steps and nothing after that.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Every r at Once" try="Drag across the diagram. Choose the period-3 window, then zoom in on the line." demo={<BifurcationDiagram />} minHeight={1050}>
        <Prose>
          For each r, skip the first several hundred steps and plot the values that come after. A single line means a steady state. Where it splits in two, the steady state has started to repel and a cycle of two has taken over. Then come four, eight, and at r ≈ 3.5699 the doublings have run out.
        </Prose>
        <Prose>
          The lower strip shows the <strong>Lyapunov exponent</strong>, the average of the logarithm of the map’s slope along the orbit. Positive means that nearby orbits part. Beyond 3.57 it is mostly positive, but calm windows cut in everywhere.
        </Prose>
        <DeepDive title="How much of the diagram is chaotic?" accentColor="teal">
          <p>
            Two theorems pull in opposite directions. Between any two values of r there is a calm one, with an attracting cycle. Jacek Graczyk and Grzegorz Świątek, and independently Mikhail Lyubich, proved that in 1997. Yet if you pick r at random, the chance of hitting a chaotic value is above zero. Michael
            Jakobson proved that in 1981. So “chaotic” r form a set with length but without any interval in it.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="The Same Number Everywhere" try="Magnify step by step. Then change the formula." demo={<FeigenbaumZoom />} minHeight={950}>
        <Prose>
          The splits come faster and faster. In 1975 Mitchell Feigenbaum, working with a pocket calculator, noticed that each gap is about 4.669 times the next. Then he tried another map and found the same number. The table repeats his measurement, using the value of r in each stretch where the cycle
          attracts most strongly.
        </Prose>
        <Prose>
          It holds for every smooth map with a single rounded hump, and he explained why: doubling and rescaling the map brings it closer each time to one universal shape. Oscar Lanford proved the existence of that shape in 1982 with the help of a computer. The number also turns up in the laboratory. Liquid
          metal and helium, heated from below, start to swirl in the same doubling pattern.
        </Prose>
      </DemoSection>

      <DemoSection title="Period Three Implies Everything" try="Raise r slowly and watch the lengths light up from the end of the row." demo={<ForcedCycles />} minHeight={900}>
        <TheoremProof
          kind="Theorem"
          name="Li and Yorke, 1975"
          statement="If a continuous map of an interval has a cycle of length 3, it has a cycle of every length."
        >
          <p>
            Let the cycle be a &lt; b &lt; c with a → b → c → a. (The other order is the mirror image.) Call I = [a, b] and J = [b, c]. The ends of I go to b and c, so by continuity the image of I covers J. The ends of J go to c and a, so the image of J covers both I and J.
          </p>
          <p>
            <em>Length 1.</em> J covers itself, so its map crosses the diagonal there: a fixed point. <em>Length n, for n = 2 or n above 3.</em> Follow the itinerary I → J → J → … → J → I with n steps. Each interval covers the next, so inside I there is a smaller interval K whose
            points follow the itinerary and whose image after n steps is all of I. That image contains K, so some x in K has x → … → x after n steps.
          </p>
          <p>
            This x visits I once and J at the other n − 1 steps, so it cannot have come back sooner, unless it sits on the shared end b. But b has length 3 and goes I, J, then a, which lies outside J, so it does not follow the itinerary.
          </p>
        </TheoremProof>
        <Prose>
          Oleksandr Sharkovskii had proved more in 1964, in a paper in Russian that few people in the West had read. He put all whole numbers in one order: 3, 5, 7, and on through the odd numbers, then twice the odd numbers, then four times them, and so on, ending with 8, 4, 2, 1. If a length is
          present, every length after it is present.
        </Prose>
        <Prose>The title of Li and Yorke’s paper, “Period three implies chaos”, gave the subject its name.</Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The logistic map goes from a steady state through repeated doublings to chaos as r grows.</li>
          <li>Chaos is exact and unpredictable at once: small errors grow at a steady rate inside a bounded space.</li>
          <li>The gaps between doublings shrink by 4.669…, the same number for every map with one smooth hump.</li>
          <li>A cycle of three forces cycles of every other length, most of them invisible because they repel.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="inside-the-mandelbrot-set">Inside the Mandelbrot Set</LessonLink> for the same diagram under a different picture, <ModuleLink href="/cycles-and-chaos/chaotic-markets">Chaotic Markets</ModuleLink> for doubling in a price model, <ModuleLink href="/chaos/routes-to-chaos">Roads to Chaos</ModuleLink> to hear the doublings, and{' '}
          <LessonLink slug="lorenz">The Lorenz Attractor</LessonLink> for chaos in continuous time.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
