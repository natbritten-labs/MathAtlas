import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { CoverGame } from '@/components/RealAnalysis/Compactness/CoverGame';
import { ExtremeValueTheorem } from '@/components/RealAnalysis/Compactness/ExtremeValueTheorem';
import { OneDeltaForAll } from '@/components/RealAnalysis/Compactness/OneDeltaForAll';

export default function CompactnessPage() {
  return (
    <RealAnalysisPageLayout slug="compactness-on-the-line">
      <Opening title="Compactness on the Line">
        An interval has infinitely many points, and infinity is hard to handle. But an interval with both its ends has a remarkable gift: in many ways it behaves as if it were finite. Take one end away and the gift is gone.
      </Opening>

      <Part
        title="Shelter for Everyone"
        intro={<>Every point of the interval gets a tent. Draw how high they are, any way you like. The machine then picks a few of them that still shelter everyone. Next, take away the point 0.</>}
        demo={<CoverGame />}
        minHeight={950}
      >
        <Proved kind="Theorem" name="Heine–Borel" statement={<>If open intervals cover all the points from 0 to 1, both ends included, then finitely many of them already do.</>}>
          <p>Call a point x good if finitely many of the intervals cover everything from 0 to x. The point 0 is good, since a single interval contains it. The good points are bounded by 1, so they have a least upper bound s, and s ≤ 1.</p>
          <p>Some interval of the cover contains s. It reaches a little to both sides of s. On the lower side it contains a good point x. Take the finitely many intervals that serve x and add this one: now everything up to s, and a little beyond it, is covered by finitely many. If s were less than 1, there would be good points beyond s, and there are none. So s = 1, and 1 is good.</p>
        </Proved>
        <Prose>Where does this break without 0? The argument starts by covering 0 with a single interval. The tents over (x/2, 3x/2) cover every x &gt; 0, and none of them starts at 0 or below.</Prose>
      </Part>

      <Part
        title="The Highest Point"
        intro={<>The violet boxes are certain to contain the whole graph. Add boxes and they close on its highest and lowest point. Leave out an end, and see whether the point survives.</>}
        demo={<ExtremeValueTheorem />}
        minHeight={950}
      >
        <Fact name="extreme value theorem">A continuous function on an interval with both ends has a greatest and a least value, and takes both.</Fact>
        <Prose>It follows from halving. Take points where the values come closer and closer to the lowest ceiling. By the theorem of Bolzano and Weierstrass some of them close in on a point. That point belongs to the interval, because its ends do, and by continuity the value there is the ceiling itself.</Prose>
      </Part>

      <Part
        title="From Many δ to One"
        intro={<>Every point has a δ of its own, and that gives it a tent. Finitely many tents cover the interval, so there is a length that always fits under one of them. Slide the stick.</>}
        demo={<OneDeltaForAll />}
        minHeight={1000}
      >
        <Fact name="Heine–Cantor">A function that is continuous on an interval with both ends is uniformly continuous there.</Fact>
        <Prose>This is the pattern of nearly every use of compactness. First solve the problem near each point, with no control over how small “near” is. Then choose finitely many of the solutions. The smallest of finitely many positive numbers is still positive. The smallest of infinitely many need not exist.</Prose>
      </Part>

      <Closing
        points={[
          <>However the points of a closed interval are covered by open ones, finitely many of those are enough.</>,
          <>Without an end point, a cover may need infinitely many.</>,
          <>On an interval with both ends, a continuous function has a highest and a lowest point and is uniformly continuous.</>,
        ]}
      >
        <LessonLink slug="limsup-and-subsequences">Limsup and Subsequences</LessonLink> for the halving argument, <ModuleLink href="/topology/compactness">Compactness</ModuleLink> for the same idea in other spaces, and <ModuleLink href="/differential-calculus/optimization">Optimization</ModuleLink> for finding the highest point with derivatives.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
