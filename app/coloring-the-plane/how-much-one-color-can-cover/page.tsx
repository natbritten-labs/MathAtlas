import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CutTheDiscs } from '@/components/ColoringPlane/Density/CutTheDiscs';
import { DropTheSpindle } from '@/components/ColoringPlane/Density/DropTheSpindle';
import { SqueezeTheLimit } from '@/components/ColoringPlane/Density/SqueezeTheLimit';

export const metadata: Metadata = {
  title: 'How Much of the Plane Can One Color Cover? | Coloring the Plane | MathAtlas',
  description: 'Croft’s tortoises cover 22.9% of the plane with no two points one unit apart. The proved upper limit fell below a quarter in 2023.',
};

export default function HowMuchOneColorCanCoverPage() {
  return (
    <ColoringThePlanePageLayout slug="how-much-one-color-can-cover">
      <Opening title="How Much One Color Can Cover">
        Turn the question round. Take just one color. How much of the plane can it cover, if no two of its points are one unit apart? If the answer is less than a quarter, four colors cannot cover everything.
      </Opening>

      <Part
        title="Croft’s Tortoises"
        intro={<>Discs one unit across, one unit apart, cover about 22.7% of the plane. Shaving them does better.</>}
        demo={<CutTheDiscs />}
        minHeight={900}
      >
        <Prose>Hallard Croft described these pieces in 1967. In almost sixty years nobody has found a set without unit distances that covers more.</Prose>
      </Part>

      <Part
        title="Throw a Spindle"
        intro={<>Croft’s set is amber. Drop a Moser spindle on it at random and count how many of its seven points land inside.</>}
        demo={<DropTheSpindle />}
        minHeight={900}
      >
        <Fact kind="Theorem">
          Let <em>G</em> be a finite graph of unit distances with <em>n</em> points, at most <em>a</em> of which can be chosen with no edge between them. Then a measurable set with no two points one unit apart covers at most <em>a</em>/<em>n</em> of the plane. For the spindle <em>a</em> = 2 and <em>n</em> = 7, so the limit is 2/7.
        </Fact>
        <Drawer title="Why the average decides it">
          <p>Place the graph at random. Each of its points is equally likely to be anywhere, so each lands in the set with probability equal to the share of the plane the set covers. On average the set catches that share of the <em>n</em> points. But it never catches more than <em>a</em>, so the share is at most <em>a</em>/<em>n</em>.</p>
          <p>How far can this go? Ákos Dúcz and Dániel Varga argue in a preprint of June 2026 that some finite graph has <em>a</em>/<em>n</em> below a quarter. It would have an enormous number of points.</p>
          <p>The same count works in reverse. If four colors cover all but a small part of the plane, a graph with few points can be thrown so that it misses the bare part entirely, as in <Link href="/coloring-the-plane/near-misses" className={LINK}>Near Misses</Link>.</p>
        </Drawer>
      </Part>

      <Part
        title="Squeezing the Limit"
        intro={<>The spindle gives 28.6%. Better arguments have brought the limit down, and in 2023 it passed a quarter.</>}
        demo={<SqueezeTheLimit />}
        minHeight={820}
      >
        <Prose>Paul Erdős had conjectured that the limit is below a quarter. The proof, by Gergely Ambrus, Adrián Csiszárik, Máté Matolcsi, Dániel Varga and Pál Zsámboki, combines Fourier analysis with a set of 23 points found by computer.</Prose>
        <Prose>These limits are for sets that have an area. A color in the original problem may be a wild set that has none, and then the argument says nothing. <ModuleLink href="/measure-theory/non-measurable-sets">Non-Measurable Sets</ModuleLink> shows how such sets arise.</Prose>
      </Part>

      <Closing
        points={[
          <>The best set known covers about 22.94% of the plane.</>,
          <>No measurable set without unit distances covers more than 24.70%.</>,
          <>So four measurable colors are not enough. Colors without an area need another argument.</>,
        ]}
      >
        <ModuleLink href="/measure-theory">Measure Theory</ModuleLink>, <ModuleLink href="/frontier-geometry/unit-distances">Unit Distances</ModuleLink>, and <Link href="/coloring-the-plane/rules-of-the-game" className={LINK}>Rules of the Game</Link> for why it matters which sets are allowed.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
