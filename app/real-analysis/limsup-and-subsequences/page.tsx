import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { BolzanoWeierstrassDemo } from '@/components/RealAnalysis/Limsup/BolzanoWeierstrassDemo';
import { LimsupCurtain } from '@/components/RealAnalysis/Limsup/LimsupCurtain';
import { PickALimit } from '@/components/RealAnalysis/Limsup/PickALimit';

export default function LimsupPage() {
  return (
    <RealAnalysisPageLayout slug="limsup-and-subsequences">
      <Opening title="Limsup and Subsequences">
        The numbers sin 1, sin 2, sin 3, … never settle on anything. But they can’t avoid settling in part. Pick the right terms and leave out the others, and you get a sequence with a limit. In this case you can even choose the limit.
      </Opening>

      <Part
        title="Hunt Down a Limit"
        intro={<>All the terms are in a box. Cut it in half and keep a half that is still crowded, by clicking it or with the buttons. From each box one term is picked, always further along than the last.</>}
        demo={<BolzanoWeierstrassDemo />}
        minHeight={900}
      >
        <Proved kind="Theorem" name="Bolzano–Weierstrass" statement={<>Every bounded sequence has a subsequence that converges.</>}>
          <p>Put all the terms in a box and halve it. At least one half contains a<sub>n</sub> for infinitely many n. Keep it, and repeat. The boxes are nested and their heights shrink to 0, so by completeness exactly one number L lies in all of them.</p>
          <p>From each box pick a term that comes later in the sequence than the one picked before. That is always possible, because infinitely many are available. The k-th pick and L are both in the k-th box, so their distance is at most its height, and that goes to 0.</p>
        </Proved>
        <Prose>The proof does not tell you which half to keep. It only says that one of them will do. A computer that has seen finitely many terms can’t be sure, and so the demo lets you choose and tells you how many terms it still has.</Prose>
      </Part>

      <Part
        title="Two Curtains"
        intro={<>The upper curtain hangs down to the highest value that is still to come, the lower one stands up to the lowest. Drag N further out and watch them close.</>}
        demo={<LimsupCurtain />}
        minHeight={850}
      >
        <Fact kind="Definition" name="limit superior and limit inferior">
          lim sup a<sub>n</sub> = lim<sub>N→∞</sub> sup {'{'}a<sub>n</sub> : n ≥ N{'}'} and lim inf a<sub>n</sub> = lim<sub>N→∞</sub> inf {'{'}a<sub>n</sub> : n ≥ N{'}'}
        </Fact>
        <Prose>Every bounded sequence has both, even if it has no limit, since the curtains move one way only and can’t pass each other. The lim sup is the largest value that some subsequence converges to, and the lim inf is the smallest.</Prose>
      </Part>

      <Part
        title="Pick Your Limit"
        intro={<>Drag the amber point to any height. The blue terms are the ones that come closer to it than every term before them.</>}
        demo={<PickALimit />}
        minHeight={850}
      >
        <Drawer title="Why sin n comes close to every value">
          <p>Walk round a circle of radius 1 in steps of length 1. You never land on the same place twice: if you did, some whole number of steps would equal a whole number of turns, and π would be a fraction.</p>
          <p>Cut the circle into 1,000 equal arcs. After 1,001 steps two of the places lie in the same arc, say those after m and n steps, with m &lt; n. So n − m steps move you by less than a thousandth of a turn, but not by zero. Repeat those n − m steps and you creep round the whole circle, missing no arc. The same works with a million arcs. So the places come arbitrarily close to every point of the circle, and their heights to every value from −1 to 1.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>In a bounded sequence there is always a subsequence that converges, and halving a box finds one.</>,
          <>The lim sup and the lim inf exist even when the limit does not, and the sequence converges exactly when they are equal.</>,
          <>The numbers sin n have a subsequence for every limit from −1 to 1.</>,
        ]}
      >
        <LessonLink slug="compactness-on-the-line">Compactness on the Line</LessonLink> for the same fact about whole intervals, <ModuleLink href="/proof-techniques/pigeonhole-principle">The Pigeonhole Principle</ModuleLink> for the argument with the arcs, and <ModuleLink href="/topology/compactness">Compactness</ModuleLink> for spaces of every kind.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
