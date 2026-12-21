import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BlackHolesPageLayout } from '@/components/BlackHoles/BlackHolesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { LightConesDemo } from '@/components/BlackHoles/Inside/LightConesDemo';
import { KruskalDemo } from '@/components/BlackHoles/Inside/KruskalDemo';
import { LastMomentsDemo } from '@/components/BlackHoles/Inside/LastMomentsDemo';

export const metadata: Metadata = {
  title: 'Inside the Horizon | Black Holes | MathAtlas',
  description:
    'Light cones that tip over at the horizon, a fall traced on Kruskal and Penrose diagrams, and why no rocket inside a black hole can buy more than πM of proper time before the singularity.',
};

const LINK = 'text-module hover:underline';
const PROSE = 'text-sm leading-relaxed text-muted-foreground';

export default function InsideTheHorizonPage() {
  return (
    <BlackHolesPageLayout slug="inside-the-horizon">
      <PageHeader title="Inside the Horizon" theme="teal">
        <p>
          Nothing that crosses the horizon comes back, so nobody outside can see what happens inside. General relativity still predicts it exactly, for a black hole that has settled down. The answer
          is stranger than a deep pit: inside, the singularity is not somewhere you could steer around. It is in your future, the way tomorrow is.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader title="Light Cones Tip Over" theme="teal" description={<p>Move a flash of light in and out across the horizon and watch which way its outgoing half goes.</p>} />
        <ClientOnly minHeight={640}>
          <LightConesDemo />
        </ClientOnly>
        <p className={PROSE}>
          Schwarzschild’s time coordinate runs to infinity at the horizon, which is why a fall seems to freeze there in{' '}
          <Link href="/black-holes/falling-in" className={LINK}>
            Falling In
          </Link>
          . Arthur Eddington in 1924 and David Finkelstein in 1958 used a time that stays finite across it. In those coordinates nothing special happens to a falling body at r = 2M, but the light cones
          have tipped so far that their outgoing edge points straight up.
        </p>
        <TheoremProof
          kind="Theorem"
          name="Inside, r is a time"
          accent="teal"
          statement={<>Inside the horizon, every future-directed path, of light or of matter, has r decreasing. No path can stay at fixed r, let alone move out.</>}
        >
          <p>
            In Schwarzschild coordinates the metric is ds² = −(1 − 2M/r)dt² + dr²/(1 − 2M/r) + r²dΩ². For r &lt; 2M the coefficient of dt² is positive and that of dr² is negative, so t is a space
            direction and r is the time direction. A path at fixed r would have ds² ≥ 0: it would be spacelike, faster than light. A path that is timelike or null must therefore change r, and
            continuity from the region just inside the horizon, where infalling paths have dr/dτ &lt; 0, fixes the direction: r decreases.
          </p>
        </TheoremProof>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Whole of Spacetime on One Page"
          theme="teal"
          description={<p>Trace a fall on the Kruskal diagram, where light always travels at 45°, and on the Penrose diagram, which draws infinity at a finite distance.</p>}
        />
        <ClientOnly minHeight={700}>
          <KruskalDemo />
        </ClientOnly>
        <p className={PROSE}>
          Martin Kruskal and George Szekeres found, independently in 1960, coordinates that cover the whole Schwarzschild geometry at once. Roger Penrose then squeezed infinity onto the edge of the
          page with a conformal map, which keeps light at 45°. On either diagram the horizon is the light ray that hovers at r = 2M, and the singularity is a horizontal line: in the diagram, a time.
        </p>
        <Formula>
          UV = (1 − r/2M) e<sup>r/2M</sup>
        </Formula>
        <DeepDive title="White holes and a second universe" accentColor="teal">
          <p>
            The full Kruskal geometry contains more than our black hole: a white hole in the past, which only emits, and a second exterior joined to ours through the interior. These are the faint
            parts of the diagram. They belong to an eternal black hole that has always existed. A black hole formed by a collapsing star replaces them with the star itself, as in{' '}
            <Link href="/black-holes/how-black-holes-form" className={LINK}>
              How Black Holes Form
            </Link>
            . The bridge between the two exteriors, the Einstein–Rosen bridge, also closes too fast for anything to cross.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="How Long You Can Last"
          theme="teal"
          description={<p>Fall in from rest, then fire a rocket once inside. Find the burn that keeps you alive longest.</p>}
        />
        <ClientOnly minHeight={680}>
          <LastMomentsDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="The longest stay"
          accent="teal"
          statement={<>No observer who crosses the horizon of a Schwarzschild black hole of mass M experiences more than πGM/c³ of proper time before reaching the singularity.</>}
        >
          <p>
            Along any path dτ² = (1 − 2M/r)dt² − dr²/(1 − 2M/r) − r²dΩ². Inside, 1 − 2M/r &lt; 0, so the first and last terms are never positive and dτ ≤ |dr|/√(2M/r − 1), with equality when dt = dΩ = 0, the radial path of energy E = 0. Integrating from r = 2M to 0
            with r = 2M sin²φ gives ∫ 4M sin²φ dφ over [0, π/2] = πM.
          </p>
        </TheoremProof>
        <p className={PROSE}>
          For a black hole of ten solar masses πM is about 0.15 milliseconds; for Sagittarius A* about a minute. Geraint Lewis and Juliana Kwan worked out in 2007 how a rocket inside should be
          fired to get close to this bound, and showed that firing hard is usually a mistake: past the sweet spot, burning more costs time.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Coordinates that stay finite at the horizon show the light cones tipping inwards: inside, even light aimed outwards moves to smaller r.</li>
          <li>Inside the horizon r plays the part of time. The singularity is a moment in every future, not a place in space.</li>
          <li>Kruskal and Penrose diagrams draw the whole geometry with light at 45°; the singularity is a horizontal line across the top.</li>
          <li>The longest anyone can live after crossing the horizon is πGM/c³, reached by the path with zero energy; rockets can only approach it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/relativity">Relativity</ModuleLink> for light cones and spacetime diagrams in flat spacetime, and{' '}
          <Link href="/black-holes/spinning-black-holes" className={LINK}>
            Spinning Black Holes
          </Link>{' '}
          for a black hole whose inside is different again.
        </p>
      </SummaryCard>
    </BlackHolesPageLayout>
  );
}
