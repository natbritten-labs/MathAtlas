import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/Fractals/shared/DemoSection';
import { EscapeRadius } from '@/components/Fractals/Mandelbrot/EscapeRadius';
import { JuliaAtlas } from '@/components/Fractals/Mandelbrot/JuliaAtlas';
import { MandelbrotExplorer } from '@/components/Fractals/Mandelbrot/MandelbrotExplorer';

export default function MandelbrotPage() {
  return (
    <FractalsPageLayout slug="mandelbrot">
      <PageHeader title="The Mandelbrot Set" theme="teal">
        <p>
          Start at 0. Square, add a fixed number c, and repeat. For some c the results run off to infinity and for others they never do. Colour the plane by which happens, and the shape that appears has no smooth edge anywhere you look.
        </p>
      </PageHeader>

      <DemoSection title="The Explorer" try="Pick a place, or drag and zoom on your own. The small picture shows the Julia set of the point under your pointer." demo={<MandelbrotExplorer />} minHeight={1100}>
        <Prose>
          The picture is recomputed at every step, so detail comes from the rule and not from a stored image. Ordinary computer numbers carry about sixteen digits, which run out at a magnification of some ten million million. Beyond that one point, the
          centre, is followed with about 120 digits, and every other pixel by its tiny difference from the centre. The mathematics has no last level; this explorer stops at a magnification of about 10<sup>80</sup>, the depth its arithmetic has
          been tested for.
        </Prose>
        <DeepDive title="How the deep zoom works" accentColor="teal">
          <p>
            Let Z<sub>n</sub> be the orbit of the centre C, worked out in long arithmetic, and let a nearby pixel be C + e with orbit Z<sub>n</sub> + d<sub>n</sub>. Subtracting one rule from the other gives
          </p>
          <Formula>
            d<sub>n+1</sub> = 2 Z<sub>n</sub> d<sub>n</sub> + d<sub>n</sub>² + e.
          </Formula>
          <p>
            Every quantity here is small or of ordinary size, so ordinary numbers will do, and only one orbit needs the long ones. K. I. Martin described the method in 2013. It can fail when a pixel’s orbit passes closer to 0 than its own
            difference from the centre. The cure used here is to notice when that happens and measure the pixel from the start of the reference orbit instead.
          </p>
          <p>The results have been compared with direct 400-bit iteration, pixel by pixel, in views down to 10<sup>−100</sup> across.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Two Is Far Enough" try="Raise the number of steps and watch the shape close in. Then try a smaller circle." demo={<EscapeRadius />} minHeight={820}>
        <Prose>No computer can wait for ever to see whether an orbit escapes. It does not have to: once an orbit is further than 2 from 0, its fate is sealed.</Prose>
        <TheoremProof kind="Theorem" name="The escape radius" statement={<>If some point of the orbit of 0 under z² + c lies further than 2 from 0, the orbit goes to infinity.</>}>
          <p>
            Suppose first that |c| ≤ 2 and |z| = 2 + ε with ε &gt; 0. Then |z² + c| ≥ |z|² − |c| ≥ (2 + ε)² − 2 &gt; 2 + 4ε. The excess over 2 at least quadruples at each step, so it grows without limit.
          </p>
          <p>
            Now suppose |c| &gt; 2. The orbit starts 0, c. Whenever |z| ≥ |c| we have |z² + c| ≥ |z|² − |c| ≥ |z|² − |z| = |z|(|z| − 1) ≥ |z|(|c| − 1). Since |c| − 1 &gt; 1, the distances grow at least as fast as a geometric progression.
          </p>
        </TheoremProof>
        <Prose>
          So the Mandelbrot set lies inside the disc of radius 2, and it is what remains after infinitely many trims. A point that escapes is certainly outside. A point that has not escaped yet is only a suspect, and every picture of the set has to say
          how long it waited.
        </Prose>
      </DemoSection>

      <DemoSection title="A Map of Julia Sets" try="Drag c, and raise the number of Julia sets on the map." demo={<JuliaAtlas />} minHeight={820}>
        <Prose>
          Each c has a <LessonLink slug="julia">Julia set</LessonLink> of its own, drawn in a different plane: there c is fixed and the starting point varies. Pierre Fatou and Gaston Julia proved around 1918 that it is in one piece when the orbit of 0 stays
          bounded, and dust when that orbit escapes. The Mandelbrot set is the record of which is which.
        </Prose>
        <Prose>
          Robert Brooks and Peter Matelski printed a rough picture of the set, made of asterisks, in a paper written for a conference of 1978 and published in 1981. Benoit Mandelbrot saw it in detail at IBM in March 1980. Adrien Douady and John Hubbard, who
          named it after Mandelbrot, proved two years later that it too is in one piece, though pictures of the time seemed to show loose specks.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A number c belongs to the Mandelbrot set when the orbit of 0 under z² + c stays bounded.</li>
          <li>An orbit that passes distance 2 never comes back, so escape can be proved in a finite number of steps. Membership usually cannot be read off a picture.</li>
          <li>The set is a map: inside it, Julia sets are connected; outside it, they are dust.</li>
          <li>Small copies of the whole set appear at every depth, each joined to the rest by threads too thin to see.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="inside-the-mandelbrot-set">Inside the Mandelbrot Set</LessonLink> for its bulbs, rays and open questions, and <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for the arithmetic of the plane.
        </p>
      </SummaryCard>
    </FractalsPageLayout>
  );
}
