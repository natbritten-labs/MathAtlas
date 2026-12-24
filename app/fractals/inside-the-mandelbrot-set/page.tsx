import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { BulbFractions } from '@/components/Fractals/Inside/BulbFractions';
import { ExternalRays } from '@/components/Fractals/Inside/ExternalRays';
import { RealAxis } from '@/components/Fractals/Inside/RealAxis';
import { AreaEstimate } from '@/components/Fractals/Inside/AreaEstimate';

export default function InsideTheMandelbrotSetPage() {
  return (
    <FractalsPageLayout slug="inside-the-mandelbrot-set">
      <PageHeader title="Inside the Mandelbrot Set" theme="teal">
        <p>
          The colours outside the set get all the attention. The black part is just as orderly. Every bulb carries a fraction, every fraction has its bulb, and you can read them off by watching where a single orbit goes.
        </p>
      </PageHeader>

      <DemoSection title="A Fraction on Every Bulb" try="Choose a bulb and step the orbit round. Then drag c to a bulb with no label." demo={<BulbFractions />} minHeight={900}>
        <Prose>The heart-shaped body is the set of c for which z² + c has a fixed point that attracts. That much can be worked out exactly.</Prose>
        <TheoremProof
          kind="Theorem"
          name="the main cardioid"
          statement={<>The map z² + c has an attracting fixed point exactly when c = μ/2 − μ²/4 for some μ with |μ| &lt; 1. At the edge point μ = e<sup>2πi·p/q</sup> a bulb is attached in which the attracting cycle has length q.</>}
        >
          <p>
            Near a fixed point z the map multiplies small distances by |2z|, the size of its derivative. So put μ = 2z. The point is fixed when z = z² + c, which gives
          </p>
          <Formula>c = z − z² = μ/2 − μ²/4,</Formula>
          <p>
            and it attracts when |μ| &lt; 1. As μ runs round the unit circle, c traces the edge of the heart. At μ = e<sup>2πi·p/q</sup> the map turns the neighbourhood of the fixed point by p/q of a full turn. After q steps everything is back where it was, to
            first order. Move c slightly outwards and the fixed point starts to repel, leaving behind a cycle of q points that stand round it and move on by p/q of a turn at each step. (That last part takes a closer look at the next terms of the map.)
          </p>
        </TheoremProof>
        <Prose>
          The sizes follow the fractions too. Between the bulbs 1/2 and 1/3, the largest is 2/5: add the tops and add the bottoms. The next largest on either side are 3/7 and 3/8, found the same way.
        </Prose>
      </DemoSection>

      <DemoSection title="Rays from Outside" try="Compare the two rays at each bulb, then send in a ray of your own." demo={<ExternalRays />} minHeight={900}>
        <Prose>
          Imagine the set as an electrically charged piece of metal, seen from far away as a single point. The lines along which a small charge would travel are the <strong>external rays</strong>. Each has a number, the angle at which it leaves for infinity, measured as a part of a full turn. In 1982 Adrien
          Douady and John Hubbard used them to prove that the set is connected.
        </Prose>
        <Prose>
          Squaring a number doubles its angle, so an orbit’s steps are doublings on the circle of angles. Fractions with odd denominators come back to themselves under doubling, and their rays land in pairs where components are attached (0 is the one ray
          that lands alone). Fractions with even denominators never come back, and their rays land on tips and branch points.
        </Prose>
      </DemoSection>

      <DemoSection title="The Real Axis" try="Slide c from the body towards the needle, then look at the small copy." demo={<RealAxis />} minHeight={950}>
        <Prose>
          Keep c on the real line and start from 0, and every step stays real. The orbit can then be plotted on one axis, straight below the c that made it. Going left through the bulbs of length 1, 2, 4, 8 and on, the settled orbit forks each time c passes from
          one to the next. This is the <LessonLink slug="bifurcation">period-doubling</LessonLink> route to chaos.
        </Prose>
      </DemoSection>

      <DemoSection title="How Large Is It?" try="Add points until the ± is small. Then change the number of steps." demo={<AreaEstimate />} minHeight={860}>
        <Prose>
          Nobody knows a formula for the area. Exact values are known for the pieces that have equations: the body covers 3π/8 and the disc to its left π/16, together about 1.374. For the rest there are counts. Thorsten Förstemann’s in 2012 gave 1.5065918849,
          with an error of about 0.000000003 judged from the scatter of the counts. That is a careful measurement and not a proof. Firm limits are much wider apart. Yuval Fisher and Jay Hill in the 1990s, and Förstemann in 2017, covered the plane with squares that a theorem places
          wholly inside or wholly outside the set. That puts the area between 1.5064 and 1.5312, if the rounding in the computer’s arithmetic did no harm.
        </Prose>
        <DeepDive title="The edge, and an open question" accentColor="teal">
          <p>
            The edge of the set is as rough as a curve in the plane can be. Mitsuhiro Shishikura proved in 1991 that its Hausdorff dimension is 2, the same as that of a solid patch. Whether the edge has any area of its own is not known.
          </p>
          <p>
            The best known open question is called <strong>MLC</strong>, short for “the Mandelbrot set is locally connected”. Roughly: near any point of the set, can you always get to its close neighbours without leaving the neighbourhood? If so, every external ray lands, the pairing of angles
            describes the set completely, and the picture you see has no hidden parts. Jean-Christophe Yoccoz proved it around 1990 at every point that is not inside an endless nest of smaller and smaller copies. Further kinds of point have been settled since, among them those at the limit of
            period doubling, in work by Dzmitry Dudko and Mikhail Lyubich first posted in 2023. As of December 2026 the full question is open.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>The bulb p/q sits where the turning at the fixed point is p/q of a full turn, and its cycles have length q.</li>
          <li>Rays numbered by angle reach the set from outside. Doubling the angle matches one step of the orbit.</li>
          <li>Along the real axis the bulbs match the forks of the period-doubling diagram.</li>
          <li>The area is about 1.5066 by counting. No formula is known, and whether the set is locally connected is open.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="mandelbrot">The Mandelbrot Set</LessonLink> to explore it, <LessonLink slug="julia">Julia Sets</LessonLink> for the pictures on the other side of the map, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for functions that keep angles.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
