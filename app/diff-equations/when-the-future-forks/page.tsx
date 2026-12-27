import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { BlowUpDemo } from '@/components/DiffEquations/Forks/BlowUpDemo';
import { LeakingBucketDemo } from '@/components/DiffEquations/Forks/LeakingBucketDemo';
import { PicardDemo } from '@/components/DiffEquations/Forks/PicardDemo';

export const metadata: Metadata = {
  title: 'When the Future Forks | Differential Equations | MathAtlas',
  description: 'An empty bucket that forgets its past, a recipe that builds the one solution from any guess, and laws whose solutions reach infinity in a finite time.',
};

export default function WhenTheFutureForksPage() {
  return (
    <DiffEquationsPageLayout slug="when-the-future-forks">
      <Opening title="When the Future Forks">
        You find an empty bucket with a hole in it. When did the last drop run out? The law of the leak is known exactly, and still nobody can tell you. For most laws, the present fixes both past and future. Here are the ones that break the rule, and the theorems that say when it holds.
      </Opening>

      <Part title="The Bucket That Forgot" intro="Choose when the bucket was unplugged. Which pasts could you tell apart by looking at it now?" demo={<LeakingBucketDemo />} minHeight={1050}>
        <Prose>
          Evangelista Torricelli found that water leaves a hole at a speed that grows with the square root of the depth. As the level drops, the flow weakens, but not quickly enough. The level reaches zero after a finite time and then stays there. Many different pasts run into the same present.
        </Prose>
        <Formula>h′ = −k√h, &nbsp; with solution &nbsp; h(t) = (√h<sub>0</sub> − kt/2)² &nbsp; until it is empty</Formula>
        <Prose>
          Run the film backwards and it becomes a fork. An empty bucket obeys the reversed law by staying empty, and also by filling up from any moment it likes. The trouble sits at h = 0, where the graph of √h is infinitely steep. Through a seeping plug the flow is in proportion to h itself, and nothing of the kind can happen.
        </Prose>
      </Part>

      <Part title="A Recipe That Builds the Solution" intro="Draw any first guess, as wrong as you like. Then let the recipe work on it." demo={<PicardDemo />} minHeight={1150}>
        <Prose>
          Émile Picard’s recipe of 1890 turns a wrong curve into a better one. Read off the slopes that the law would give along the guess, add them up from the start, and use the result as the next guess. If the law is not too steep in y, each round shrinks every mistake, and all guesses are drawn to one curve.
        </Prose>
        <Fact name="Picard and Lindelöf">
          Let f be continuous near (t<sub>0</sub>, y<sub>0</sub>), and suppose there is a number L with |f(t, y) − f(t, z)| ≤ L|y − z| for all points there. Then y′ = f(t, y) with y(t<sub>0</sub>) = y<sub>0</sub> has exactly one solution on some interval around t<sub>0</sub>.
        </Fact>
        <Fact name="Peano">
          If f is only continuous near (t<sub>0</sub>, y<sub>0</sub>), there is still at least one solution on some interval around t<sub>0</sub>. There may be more than one.
        </Fact>
        <Prose>
          Both theorems promise a short stretch and no more. The condition with L is named after Rudolf Lipschitz. The law y′ = 2√|y| breaks it at zero, where no L is large enough, and that is just where its solutions fork.
        </Prose>
        <Drawer title="Grönwall’s inequality: how far can two futures drift apart?">
          <p>Take two solutions y and z of the same law, with the same L. The gap g = |y − z| can grow at most at the rate L·g. Thomas Grönwall’s lemma of 1919 turns this into a bound:</p>
          <p className="my-2 text-center font-serif">|y(t) − z(t)| ≤ |y(0) − z(0)| · e<sup>L|t|</sup></p>
          <p>If the gap is zero at the start, it stays zero. That is uniqueness. If it is small at the start, it stays small for a while, though “a while” can be short when L is large. The same lemma is at work wherever a small error has to be followed through time, from <ModuleLink href="/navier-stokes/two-dimensions-is-solved">fluids in two dimensions</ModuleLink> to the error of a computer’s solution.</p>
        </Drawer>
        <Drawer title="Why the rounds close in">
          <p>Suppose two guesses differ by at most d on an interval of length T. After one round they differ by at most L·T·d, because the slopes differ by at most L·d and are added up over a time T. If L·T is smaller than 1, every round shrinks the difference, and such a map has exactly one fixed point. <ModuleLink href="/real-analysis/contractions-and-fixed-points">Contractions and Fixed Points</ModuleLink> tells that story. Counted more carefully, after n rounds the factor is (LT)<sup>n</sup>/n!, and this goes to zero for every T.</p>
        </Drawer>
      </Part>

      <Part title="A Future That Ends" intro="Raise the power past 1. What happens to the time at which the curve reaches infinity?" demo={<BlowUpDemo />} minHeight={950}>
        <Prose>
          The law y′ = y² could not be smoother, and its solutions still run out of future. Growth in proportion to y gives an exponential, which is finite at every moment. Growth in proportion to y² doubles in half the time after each doubling, and the doublings all fit into a finite time.
        </Prose>
        <Formula>y′ = y<sup>p</sup>, &nbsp; y(0) = y<sub>0</sub> &gt; 0, &nbsp; p &gt; 1: &nbsp; infinity at time y<sub>0</sub><sup>1−p</sup> / (p − 1)</Formula>
        <Prose>
          In 1960 three scientists in Illinois fitted such a law to the numbers of mankind and found that they would become infinite on Friday, 13 November 2026. The date has passed. A formula can fit the past well and still say nothing true about the day on which it breaks down. Whether a law blows up can also be the deepest question about it. For the <ModuleLink href="/navier-stokes/burgers-and-blow-up">equations of fluids</ModuleLink> in three dimensions, it is one of the great problems.
        </Prose>
        <Fact kind="Fact" name="How a solution can end">
          Let f be continuous and Lipschitz in y near every point, for all t and y. If the solution of y′ = f(t, y) cannot be continued beyond a finite time T, then |y(t)| grows beyond every bound as t approaches T.
        </Fact>
      </Part>

      <Closing points={[
        'If the law is continuous, there is a solution for a while. If it is not too steep as well, there is only one.',
        'Where the law is too steep, pasts can merge and futures can fork.',
        'Even a smooth law can carry its solution to infinity in a finite time.',
      ]}>
        <ModuleLink href="/real-analysis/contractions-and-fixed-points">Contractions and Fixed Points</ModuleLink> for the proof behind the recipe, <ModuleLink href="/navier-stokes/non-uniqueness">Non-Uniqueness</ModuleLink> for fluids whose future may fork, and <Link href="/diff-equations/numerical" className={LINK}>Numerical Methods</Link> for following a solution when no formula is at hand.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
