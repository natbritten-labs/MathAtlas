import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { CauchyMachine } from '@/components/RealAnalysis/Numbers/CauchyMachine';
import { ThreeFaces } from '@/components/RealAnalysis/Numbers/ThreeFaces';
import { EqualityRace } from '@/components/RealAnalysis/Numbers/EqualityRace';

export default function WhatIsARealNumberPage() {
  return (
    <RealAnalysisPageLayout slug="what-is-a-real-number">
      <Opening title="What Is a Real Number?">
        Nobody has ever written √2 out in full. What we have is a promise: ask for any accuracy and you will get a fraction that good. This lesson takes the promise seriously and makes it the definition.
      </Opening>

      <Part
        title="Terms That Crowd Together"
        intro={<>Each dot of the picture compares two terms of a sequence. Green means that they are closer than ε. Drag the amber corner until its whole square is green.</>}
        demo={<CauchyMachine />}
        minHeight={950}
      >
        <Fact kind="Definition" name="Cauchy sequence">
          For every ε &gt; 0 there is an N such that |a<sub>m</sub> − a<sub>n</sub>| &lt; ε whenever m, n ≥ N.
        </Fact>
        <Prose>The definition never mentions a limit. That is its strength: a Cauchy sequence of fractions can be handled even where the number it approaches is not a fraction. Small steps are not enough, as the sums 1 + 1/2 + 1/3 + … show. All later terms have to be close to each other, not just neighbours.</Prose>
        <Drawer title="Building the real numbers from sequences">
          <p>Take all Cauchy sequences of fractions. Call two of them equal if their differences shrink to 0. Each family of equal sequences is one real number. Add and multiply them term by term.</p>
          <p>With this definition 0.999… and 1 are the same number, because the sequences 0.9, 0.99, 0.999, … and 1, 1, 1, … differ by 1/10<sup>n</sup>, which shrinks to 0. No choice was made to declare them equal. Nothing separates them.</p>
        </Drawer>
      </Part>

      <Part
        title="Three Faces of One Number"
        intro={<>A rectangle of height 1 and width x is cut into the largest squares that fit, then the leftover is cut in the same way. Drag its corner, or type a number.</>}
        demo={<ThreeFaces />}
        minHeight={900}
      >
        <Prose>The numbers of squares are the continued fraction of x. Stop early and you get a fraction, and these are the best ones for their size. Decimals depend on our ten fingers. The squares depend only on x.</Prose>
        <Proved
          kind="Theorem"
          statement={<>The rectangle with sides 1 and √2 can never be used up by squares.</>}
        >
          <p>Cut off the first square. What is left has sides √2 − 1 and 1. Two squares fit into it, and they leave a piece with sides √2 − 1 and 1 − 2(√2 − 1) = 3 − 2√2 = (√2 − 1)<sup>2</sup>.</p>
          <p>The long side of this piece is again 1/(√2 − 1) times the short side. So it has the same shape as the one before, and two squares fit again, for ever. If √2 were a fraction p/q, every piece would have sides that are whole multiples of 1/q. They shrink at each step, and so they would run out.</p>
        </Proved>
      </Part>

      <Part
        title="Equality Rings No Bell"
        intro={<>Two numbers run side by side through their digits. Drag down to work out more places and see whether they part. Then type a pair of your own that stays together for longer.</>}
        demo={<EqualityRace />}
        minHeight={950}
      >
        <Prose>If two numbers differ, you will find out after finitely many digits. If they are equal, the digits keep agreeing and you never learn whether the next one would have settled it. That is why analysis proves equality in a roundabout way:</Prose>
        <Fact>If |a − b| &lt; ε for every ε &gt; 0, then a = b.</Fact>
      </Part>

      <Closing
        points={[
          <>A real number is what a Cauchy sequence of fractions closes in on, and two sequences name the same number when their difference shrinks to 0.</>,
          <>Terms that take ever smaller steps can still run off to infinity.</>,
          <>The squares in a rectangle end exactly when its sides are in a ratio of whole numbers.</>,
          <>Digits can prove that two numbers differ, but never that they are equal.</>,
        ]}
      >
        <LessonLink slug="foundations">The Holes in the Fractions</LessonLink> for real numbers as cuts, <ModuleLink href="/diophantine-approximation/continued-fractions">Continued Fractions</ModuleLink> for more about the squares, and <ModuleLink href="/theory-of-computation/the-halting-problem">The Halting Problem</ModuleLink> for questions no program can decide.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
