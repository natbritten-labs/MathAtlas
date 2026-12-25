import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { RealAnalysisPageLayout } from '@/components/RealAnalysis/RealAnalysisPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Proved, Prose } from '@/components/RealAnalysis/shared/Part';
import { MapOnTheGround } from '@/components/RealAnalysis/FixedPoints/MapOnTheGround';
import { CobwebContraction } from '@/components/RealAnalysis/FixedPoints/CobwebContraction';
import { PicardIteration } from '@/components/RealAnalysis/FixedPoints/PicardIteration';

export default function ContractionsPage() {
  return (
    <RealAnalysisPageLayout slug="contractions-and-fixed-points">
      <Opening title="Contractions and Fixed Points">
        Type any number into a calculator, set it to radians and press the cosine key over and over. You will always end up at 0.739085… One short theorem explains this, finds a treasure on a map, and solves differential equations.
      </Opening>

      <Part
        title="Drop a Map on the Ground"
        intro={<>A map of the island lies on the island. Shift it, turn it, squash it. On the map there is a picture of the map, and so on. Where does it all lead?</>}
        demo={<MapOnTheGround />}
        minHeight={900}
      >
        <Proved kind="Theorem" name="Banach’s fixed-point theorem" statement={<>Let X be a complete metric space with at least one point, and let T map X into itself so that d(Tx, Ty) ≤ k · d(x, y) for all x and y, with one fixed k &lt; 1. Then T has exactly one fixed point, and x, Tx, TTx, … tends to it from every x.</>}>
          <p>Start anywhere and let D be the length of the first step. The next step is at most kD long, the one after it at most k<sup>2</sup>D, and so on. From step n on, all the steps together are no longer than k<sup>n</sup>D/(1 − k).</p>
          <p>That tends to 0, so the points form a Cauchy sequence. Because X is complete, they have a limit p. T is continuous, so Tp is the limit of the same sequence moved on by one step, and that is p again.</p>
          <p>If q were another fixed point, then d(p, q) = d(Tp, Tq) ≤ k · d(p, q). With k &lt; 1 this is only possible if the distance is 0.</p>
        </Proved>
        <Prose>Stefan Banach published the idea in 1922, for spaces of functions, and used it to solve integral equations. The proof needs only distances and completeness, so it is usually stated in the general form above.</Prose>
      </Part>

      <Part
        title="Press the Key Again"
        intro={<>From a value go up or down to the curve, then across to the line, and repeat. The violet interval is where the theorem has to be checked. Move its ends.</>}
        demo={<CobwebContraction />}
        minHeight={1000}
      >
        <Prose>By the mean value theorem, the largest slope on the interval is a valid k. The proof also gives a bill in advance: after n steps you are within k<sup>n</sup>D/(1 − k) of the goal, where D is the length of the first step. The recipe x/2 + 1/x for √2 is ancient: Heron of Alexandria described it in the first century. Its slope at √2 is 0, which is why it is so quick.</Prose>
        <Drawer title="Why “closer” is not enough">
          <p>Take T(x) = x + 1/x for x ≥ 1. For any two different points, T(x) and T(y) are closer together than x and y. But T has no fixed point, since 1/x is never 0.</p>
          <p>The trouble is that the factor creeps up to 1 far out. Banach’s theorem needs one k below 1 that serves for all pairs.</p>
        </Drawer>
      </Part>

      <Part
        title="Guess a Curve, Improve It"
        intro={<>Here one “point” is a whole curve. A round takes a guess y, puts it into the equation and integrates. Draw a first guess, the worse the better, and add rounds.</>}
        demo={<PicardIteration />}
        minHeight={1100}
      >
        <Fact name="Picard and Lindelöf">
          Let f be continuous near (t<sub>0</sub>, y<sub>0</sub>), and suppose |f(t, y) − f(t, z)| ≤ L|y − z| there for one fixed L. Then y′ = f(t, y) with y(t<sub>0</sub>) = y<sub>0</sub> has exactly one solution on some interval around t<sub>0</sub>.
        </Fact>
        <Prose>The solution is a curve with y(t) = y<sub>0</sub> + the integral of f(s, y(s)) from t<sub>0</sub> to t. The right-hand side takes a curve and gives a curve. If the interval is short enough, it brings any two curves closer, measured by their largest distance. The curves form a complete space, because <LessonLink slug="function-sequences">uniform limits of continuous functions are continuous</LessonLink>. So there is one fixed point, and it is the solution.</Prose>
      </Part>

      <Closing
        points={[
          <>A map that shrinks all distances by a fixed factor leaves exactly one point where it is.</>,
          <>You find that point by repeating the map, and you know beforehand how long it takes.</>,
          <>A differential equation is a fixed-point problem for curves.</>,
        ]}
      >
        <ModuleLink href="/topology/fixed-points">Fixed Points</ModuleLink> for maps that shrink nothing and still have one, <ModuleLink href="/fractals/the-chaos-game">The Chaos Game</ModuleLink> for several contractions at once, and <ModuleLink href="/diff-equations/numerical">Numerical Methods</ModuleLink> for following a solution step by step.
      </Closing>
    </RealAnalysisPageLayout>
  );
}
