import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { CompletenessAxiomDemo } from '@/components/RealAnalysis/Foundations/CompletenessAxiomDemo';
import { NestedIntervalsDemo } from '@/components/RealAnalysis/Foundations/NestedIntervalsDemo';
import { DensityDemo } from '@/components/RealAnalysis/Foundations/DensityDemo';
import { DedekindCutsDemo } from '@/components/RealAnalysis/Foundations/DedekindCutsDemo';

export default function FoundationsPage() {
  return (
    <RealAnalysisPageLayout slug="foundations">
      <Opening title="The Holes in the Fractions">
        Calculus works, and for two centuries nobody could say exactly why. The trouble starts with the line itself. Fractions are packed so tightly that between any two there is another, and yet they leave holes. Every theorem of analysis depends on filling them.
      </Opening>

      <Part
        title="Fall Through"
        intro={<>The floor here is made of fractions. Let the ball go at √2, then at 22/7. You can also drag the picture up and down.</>}
        demo={<CompletenessAxiomDemo />}
        minHeight={900}
      >
        <Proved
          kind="Theorem"
          statement={<>No fraction has square 2.</>}
        >
          <p>Suppose (p/q)<sup>2</sup> = 2 with p/q in lowest terms. Then p<sup>2</sup> = 2q<sup>2</sup> is even, so p is even, say p = 2r. Now 4r<sup>2</sup> = 2q<sup>2</sup>, so q<sup>2</sup> = 2r<sup>2</sup> is even and q is even too. But p/q was in lowest terms, so p and q cannot both be even.</p>
        </Proved>
        <Prose>A zoom can never prove this. It can only show that no fraction with a small denominator is in the way. The proof covers all of them at once.</Prose>
      </Part>

      <Part
        title="Trap a Number"
        intro={<>One end of the bar gives a negative value, the other a positive one. Drag the amber point to where you think the change is, cut there, and keep the part where the sign still changes.</>}
        demo={<NestedIntervalsDemo />}
        minHeight={900}
      >
        <Prose>Each interval lies inside the one before, and their widths shrink to nothing. On the real line there is always exactly one point inside all of them. That is the nested interval property, and among fractions alone it is false: the intervals around √2 have no fraction in common.</Prose>
      </Part>

      <Part
        title="Always One More"
        intro={<>Drag the two amber points together, then keep squeezing. The tree lists every fraction between 0 and 1 exactly once, simple ones first.</>}
        demo={<DensityDemo />}
        minHeight={900}
      >
        <Drawer title="Why some 1/N always fits">
          <p>For any positive real number x there is a whole number N larger than 1/x, and so 1/N is smaller than x. This is the Archimedean property. If it failed, the whole numbers would have a ceiling and so a lowest ceiling, s. Then s − 1 would not be a ceiling, some whole number n would be larger than s − 1, and n + 1 would be larger than s.</p>
          <p>Now take two points a distance x apart and an N with 1/N &lt; x. The multiples of 1/N are spaced more closely than x, so one of them lands strictly between the points. Between any two real numbers there is a fraction, and by shifting everything by √2 there is an irrational number too.</p>
        </Drawer>
        <Prose>So fractions and irrational numbers are both everywhere. In the sense of counting they are far from equal, though: the fractions can be put in a list and the irrational numbers can’t. See <ModuleLink href="/set-theory/uncountable-sets">Uncountable Sets</ModuleLink>.</Prose>
      </Part>

      <Part
        title="The Cut Is the Number"
        intro={<>Type a condition. It picks out a set of fractions, and everything below some member of the set forms the lower side.</>}
        demo={<DedekindCutsDemo />}
        minHeight={800}
      >
        <Proved
          kind="Theorem"
          name="Least upper bound"
          statement={<>Every nonempty set of real numbers that has an upper bound has a least one.</>}
        >
          <p>Think of each real number as a cut: the set of all fractions below it. Take the union L of the lower sides of all the numbers in the set. L is not empty, because the set is not. It is not everything, because an upper bound of the set keeps the large fractions out. If a fraction is in L, so are all smaller ones, and L has no largest member because none of the lower sides has. So L is a cut, and therefore a real number.</p>
          <p>It contains every lower side, so it is an upper bound. Any other upper bound contains every lower side too, and so contains their union L. Nothing smaller will do.</p>
        </Proved>
        <Drawer title="Dedekind in 1858">
          <p>Richard Dedekind had to teach calculus in Zürich in the autumn of 1858 and was dissatisfied with having to appeal to pictures. He dated his idea of the cut to 24 November of that year, and published it in 1872 as <em>Stetigkeit und irrationale Zahlen</em> (Continuity and Irrational Numbers). Georg Cantor and Eduard Heine published a different construction, from sequences of fractions, in the same year.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Between any two fractions there is another, and the fractions still leave holes.</>,
          <>Nested intervals that shrink to nothing close on exactly one real number.</>,
          <>A cut of the fractions is a real number, whether or not a fraction sits on it.</>,
          <>Completeness, that every set with a ceiling has a lowest ceiling, is what separates the real line from the fractions.</>,
        ]}
      >
        <LessonLink slug="what-is-a-real-number">What Is a Real Number?</LessonLink> for the same numbers built from sequences, <ModuleLink href="/diophantine-approximation/how-close-can-a-fraction-get">How Close Can a Fraction Get?</ModuleLink> for the race between fractions near √2, and <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for another way to fill in the fractions.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
