import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ColoringThePlanePageLayout } from '@/components/ColoringPlane/ColoringThePlanePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/ColoringPlane/shared/Part';
import { StatusBoard } from '@/components/ColoringPlane/Status/StatusBoard';
import { WhatWouldSettleIt } from '@/components/ColoringPlane/Status/WhatWouldSettleIt';

export const metadata: Metadata = {
  title: 'Hadwiger–Nelson Problem: Status in December 2026 | Coloring the Plane | MathAtlas',
  description: 'Seven colors are enough, four are not, and a Lean proof says five are not either. What is refereed, what is claimed, and what is open, with sources.',
};

export default function WhereItStandsPage() {
  return (
    <ColoringThePlanePageLayout slug="where-it-stands">
      <Opening title="Where It Stands">
        Seven colors are enough and four are not: that much is refereed. A Lean proof of October 2026, re-checked independently and not yet refereed, says that five are not enough either. Whether the answer is six or seven, nobody knows.
      </Opening>

      <Part
        title="The Board"
        intro={<>Each entry says what is known, what it rests on, and where to read it.</>}
        demo={<StatusBoard />}
        minHeight={1100}
      >
        <Fact kind="Status">
          5 ≤ <span className="whitespace-nowrap not-italic">χ(ℝ<sup>2</sup>)</span> ≤ 7 from refereed work. 6 ≤ <span className="whitespace-nowrap not-italic">χ(ℝ<sup>2</sup>)</span> ≤ 7 if the Lean proof of 2026 holds up. It has been re-checked independently and is not yet refereed.
        </Fact>
        <Drawer title="Why keep the two apart?">
          <p>A Lean proof that an outsider has re-run is strong evidence. A computer has followed every step from the axioms, and a reviewer with no part in the work has compared the formal statement with the claim. What is still missing is the judgment of specialists who have read the argument.</p>
          <p>Several later results use a theorem from the same manuscript. They inherit its status, whatever else has been checked about them.</p>
        </Drawer>
      </Part>

      <Part
        title="What Would Settle It?"
        intro={<>Suppose one of these headlines appeared tomorrow. What would be left?</>}
        demo={<WhatWouldSettleIt />}
        minHeight={760}
      >
        <Prose>People have guessed both ways. Alexander Soifer conjectured that the answer is seven. James Davies, writing after the claim of 2026, conjectures that it is six.</Prose>
      </Part>

      <Closing
        points={[
          <>Refereed: at least five, at most seven.</>,
          <>A Lean proof, re-checked independently, not yet refereed: at least six.</>,
          <>Open: six or seven, and a small graph that needs six.</>,
        ]}
      >
        <Link href="/great-problems" className={LINK}>Great Problems</Link> for other questions like this one, and <Link href="/coloring-the-plane/five-is-not-enough" className={LINK}>Is Five Enough?</Link> for the argument of 2026.
      </Closing>
    </ColoringThePlanePageLayout>
  );
}
