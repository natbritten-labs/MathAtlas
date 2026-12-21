import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { DarkStarDemo } from '@/components/BlackHoles/WhatIs/DarkStarDemo';
import { HorizonSizeDemo } from '@/components/BlackHoles/WhatIs/HorizonSizeDemo';
import { HorizonDensityDemo } from '@/components/BlackHoles/WhatIs/HorizonDensityDemo';
import { KNOWN_BLACK_HOLES } from '@/lib/black-holes/data/catalogue';
import { M_SUN, formatLength, schwarzschildRadius, sci } from '@/lib/black-holes/units';

export const metadata: Metadata = {
  title: 'What Is a Black Hole? | Black Holes | MathAtlas',
  description:
    'A black hole is a region that light cannot leave. Squeeze the Sun until its escape speed reaches that of light, size the horizon of any mass, and see why the biggest black holes are thinner than air.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function WhatIsABlackHolePage() {
  return (
    <BlackHolesPageLayout slug="what-is-a-black-hole">
      <PageHeader title="What Is a Black Hole?" theme="teal">
        <p>
          A black hole is a region of space that nothing, not even light, can leave. Its boundary is the event horizon. For a hole that does not spin, the horizon is a sphere of radius 2GM/c²,
          where M is the mass inside. That one formula sets the scale for everything in this module.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Michell’s Dark Star"
          theme="teal"
          description={<p>Pick a body and squeeze it without changing its mass. Watch the speed needed to escape from its surface climb towards the speed of light.</p>}
        />
        <ClientOnly minHeight={640}>
          <DarkStarDemo />
        </ClientOnly>
        <p className={PROSE}>
          In a letter read to the Royal Society on 27 November 1783, the English clergyman and natural philosopher John Michell pointed out that light, if it is made of particles that gravity
          pulls on, should slow down as it leaves a star. A star dense enough would pull its light back, and “all light emitted from such a body would be made to return towards it”. Pierre-Simon
          Laplace reached the same idea independently in his <em>Exposition du système du monde</em> of 1796, calling such stars <em>corps obscurs</em>, dark bodies.
        </p>
        <TheoremProof
          kind="Theorem"
          name="The dark-star radius"
          accent="teal"
          statement={
            <>
              In Newton’s gravity, the escape speed from the surface of a body of mass M and radius R is √(2GM/R). It reaches the speed of light c when R = 2GM/c².
            </>
          }
        >
          <p>
            A particle of mass m escapes just barely when its kinetic energy equals the work needed to lift it to infinity: ½mv² = GMm/R. So v = √(2GM/R), whatever m is. Setting v = c gives
            R = 2GM/c².
          </p>
        </TheoremProof>
        <p className={PROSE}>
          The same radius comes out of general relativity, but the agreement is partly luck: the Newtonian argument treats light as a ball thrown upwards, which it is not. In Einstein’s theory
          light always travels at c locally. What changes near the hole is the shape of space and time, until at r = 2GM/c² every future direction points inwards. Light aimed straight out from
          just above that radius does escape, slowly and redshifted; from inside, it does not.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Size of the Horizon"
          theme="teal"
          description={<p>Choose a mass, from a kilogram up to the largest black holes known, and compare its horizon with things of familiar size.</p>}
        />
        <ClientOnly minHeight={560}>
          <HorizonSizeDemo />
        </ClientOnly>
        <p className={PROSE}>
          Karl Schwarzschild found the exact solution of Einstein’s equations outside a single round mass in the winter of 1915–16, while serving in the German army on the Russian front. Einstein
          presented it to the Prussian Academy on 13 January 1916; Schwarzschild died that May. The radius r<sub>s</sub> = 2GM/c² in his solution is now called the Schwarzschild radius. For the
          Sun it is {formatLength(schwarzschildRadius(M_SUN))}, for the Earth about 9 millimetres.
        </p>
        <Formula>
          r<sub>s</sub> = 2GM/c² ≈ 2.95 km × (M / M☉)
        </Formula>
        <p className={PROSE}>
          Because r<sub>s</sub> is proportional to M, the picture near a black hole is the same at every mass, only scaled. The natural unit of length is GM/c², half the Schwarzschild radius,
          and the natural unit of time is GM/c³: about 5 microseconds for the Sun and 21 seconds for the black hole at the centre of the Milky Way. Lessons such as{' '}
          <Link href="/black-holes/orbits" className={LINK}>
            Orbits
          </Link>{' '}
          and{' '}
          <Link href="/black-holes/bending-light" className={LINK}>
            Bending Light
          </Link>{' '}
          measure everything in these units, writing M for GM/c² so that the horizon sits at r = 2M.
        </p>
        <div className="overflow-x-auto rounded-xl border bg-card p-4">
          <table className="w-full min-w-[36rem] text-sm">
            <caption className="mb-2 text-left text-xs text-muted-foreground">
              Measured black holes used as examples in this module, with their Schwarzschild radii computed from the published masses. Sources retrieved 20 December 2026.
            </caption>
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="py-1 pr-3 font-medium">Black hole</th>
                <th className="py-1 pr-3 text-right font-medium">Mass (M☉)</th>
                <th className="py-1 pr-3 text-right font-medium">r<sub>s</sub></th>
                <th className="py-1 font-medium">Source</th>
              </tr>
            </thead>
            <tbody>
              {KNOWN_BLACK_HOLES.map((b) => (
                <tr key={b.id} className="border-b border-border/40 align-top">
                  <td className="py-1 pr-3">
                    {b.name}
                    <span className="block text-xs text-muted-foreground">{b.note}</span>
                  </td>
                  <td className="whitespace-nowrap py-1 pr-3 text-right font-mono tabular-nums">{b.mass >= 1e5 ? sci(b.mass, 4) : b.mass}</td>
                  <td className="whitespace-nowrap py-1 pr-3 text-right font-mono tabular-nums">{formatLength(schwarzschildRadius(b.mass * M_SUN))}</td>
                  <td className="py-1 text-xs text-muted-foreground">{b.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Dense, or Not"
          theme="teal"
          description={<p>Slide the mass and read off the average density inside the horizon. The measured black holes are marked in rose.</p>}
        />
        <ClientOnly minHeight={600}>
          <HorizonDensityDemo />
        </ClientOnly>
        <p className={PROSE}>
          Black holes are often described as incredibly dense. That is true of small ones: a black hole of a few solar masses packs its mass into a ball a few tens of kilometres across, denser
          than an atomic nucleus. But the density falls as the square of the mass grows, and the black hole in M87 has an average density lower than that of air. What makes a black hole is not
          density as such but enough mass inside its own Schwarzschild radius.
        </p>
        <DeepDive title="Who named them?" accentColor="teal">
          <p>
            For decades the objects had no settled name: “frozen stars” in the Soviet literature, “collapsed stars” or “gravitationally completely collapsed objects” elsewhere. The words
            “black hole” first appeared in print in January 1964, in Ann Ewing’s report for <em>Science News Letter</em> on a meeting of the American Association for the Advancement of Science
            in Cleveland, without saying who had used the phrase. John Wheeler used it in a lecture on 29 December 1967 and his authority made it stick, though he never claimed to have coined it.
          </p>
        </DeepDive>
        <DeepDive title="Why the density falls as 1/M²" accentColor="teal">
          <p>The horizon’s radius grows like M, so the volume inside it grows like M³. Dividing,</p>
          <Formula>ρ = M / ((4/3)π r<sub>s</sub>³) = 3c⁶ / (32π G³ M²).</Formula>
          <p>
            Set ρ equal to the density of water, 1,000 kg/m³, and solve for M: about 1.4 × 10⁸ solar masses. Heavier black holes are, on average, less dense than water. This is the
            flat-space volume; inside the horizon the radial direction is timelike, so “the volume inside” has no single meaning, and the number is best read as a measure of how compact the hole is.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A black hole is a region that nothing can leave; its boundary is the event horizon.</li>
          <li>For a non-spinning hole the horizon has radius r<sub>s</sub> = 2GM/c², about 3 km per solar mass. Michell and Laplace found the same radius from Newton’s escape speed.</li>
          <li>Everything near a black hole scales with its mass, so lengths are measured in GM/c² and times in GM/c³.</li>
          <li>The mean density inside the horizon falls as 1/M²: small black holes are denser than nuclei, the largest are thinner than air.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for the curved spacetime behind the horizon,{' '}
          <Link href="/black-holes/how-black-holes-form" className={LINK}>
            How Black Holes Form
          </Link>{' '}
          for how stars get there, and{' '}
          <Link href="/black-holes/falling-in" className={LINK}>
            Falling In
          </Link>{' '}
          for what crossing the horizon is like.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
