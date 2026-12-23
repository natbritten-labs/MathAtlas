import React from 'react';
import type { Metadata } from 'next';
import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { Intro, LessonLink, Part, Prose, Takeaways } from '@/components/ComplexAnalysis/shared/Part';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { WalkRoundABranchPoint } from '@/components/ComplexAnalysis/ManyValued/WalkRoundABranchPoint';
import { ChooseTheCut } from '@/components/ComplexAnalysis/ManyValued/ChooseTheCut';
import { RiemannSurfaceWalk } from '@/components/ComplexAnalysis/ManyValued/RiemannSurfaceWalk';

export const metadata: Metadata = {
  title: 'Functions with Many Values | Complex Analysis | MathAtlas',
  description: 'Walk √z and log z round a branch point and come back to a different value. Move the branch cut, and walk on the Riemann surface where the function has one value again.',
};

export default function ManyValuedPage() {
  return (
    <ComplexPageLayout slug="many-valued-functions">
      <Intro title="Functions with Many Values">
        Every number except 0 has two square roots and infinitely many logarithms. You can choose one at each point. What you cannot do is choose them so that the choice never jumps, and the reason is that going round 0 changes the answer.
      </Intro>

      <Part
        title="Come Back Different"
        intro="Start at the white dot with one value of √z and keep hold of it as you walk, letting it change only smoothly. Go round 0 once and return to the start. Then go round again."
        demo={<WalkRoundABranchPoint />}
        minHeight={920}
      >
        <Theorem accent="orange" kind="Why">
          Carried once anticlockwise round 0, the angle of z grows by 2π. So the angle of √z grows by π, which changes its sign, and log z = ln|z| + i arg z grows by 2πi.
        </Theorem>
        <Prose>
          A point with this property is a <strong>branch point</strong>. For √(z² − 1) there are two, at 1 and −1. Go round one and the sign changes. Go round both and the changes cancel.
        </Prose>
      </Part>

      <Part
        title="Put the Tear Where You Like"
        intro="To get one value at each point, cut the plane along a line you agree not to cross. The colours then break along the cut. Swing it round and see that nothing about the function decides where it goes."
        demo={<ChooseTheCut />}
        minHeight={900}
      >
        <DeepDive title="When rules for logarithms and powers fail" accentColor="orange">
          <p>
            With the cut along the negative axis, the principal logarithm has imaginary part in (−π, π]. The sum of two such angles can leave that range, so log(zw) = log z + log w is only true up to a multiple of 2πi. Take z = w = −1: the left side is log 1 = 0 and the right side is 2πi.
          </p>
          <p>
            The same slip produces the old paradox −1 = √−1·√−1 = √((−1)(−1)) = √1 = 1. The step that fails is √a√b = √(ab), which holds for positive numbers and not in general. Powers inherit the ambiguity, since z<sup>a</sup> means e<sup>a log z</sup>. For instance iⁱ has the values
          </p>
          <Formula>
            e<sup>−π/2 + 2πk</sup>, k any integer,
          </Formula>
          <p>all of them real. The principal one is about 0.2079.</p>
        </DeepDive>
      </Part>

      <Part
        title="A Surface with Room for All of Them"
        intro="Instead of forbidding a line, give the function more room. Over each z stack one point for every value, and join them up smoothly. On this surface √z has a single value everywhere, and nothing is torn."
        demo={<RiemannSurfaceWalk />}
        minHeight={980}
      >
        <Prose>
          Bernhard Riemann introduced these surfaces in his Göttingen dissertation of 1851. The change of view is that the surface is the natural home of the function, and the plane below only its shadow. In topology such a surface, away from its branch points, is a covering space: see <ModuleLink href="/algebraic-topology/covering-spaces">Algebraic Topology: Covering Spaces</ModuleLink>.
        </Prose>
      </Part>

      <Takeaways
        points={[
          'Carried by continuity round a branch point, √z changes sign and log z gains 2πi.',
          'A branch cut is a line you agree not to cross so that the function has one value. Its position is a choice; its end points are not.',
          'On its Riemann surface the function has one value at every point. √z needs two sheets, log z infinitely many.',
          'Familiar rules such as log(zw) = log z + log w hold only up to a change of branch.',
        ]}
      >
        <LessonLink to="analytic-continuation">Analytic Continuation</LessonLink> for carrying any function along a path, and <ModuleLink href="/topology/winding-numbers">Topology: Winding Numbers</ModuleLink>.
      </Takeaways>
    </ComplexPageLayout>
  );
}
