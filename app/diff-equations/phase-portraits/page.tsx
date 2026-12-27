import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { GeneSwitchDemo } from '@/components/DiffEquations/Portraits/GeneSwitchDemo';
import { PhasePortraitDemo } from '@/components/DiffEquations/Portraits/PhasePortraitDemo';
import { WholePlaneDemo } from '@/components/DiffEquations/Portraits/WholePlaneDemo';

export const metadata: Metadata = {
  title: 'Phase Portraits | Differential Equations | MathAtlas',
  description: 'See every future of two rival species in one picture, flip a switch built from two genes, and look at the whole infinite plane inside a disc.',
};

export default function PhasePortraitsPage() {
  return (
    <DiffEquationsPageLayout slug="phase-portraits">
      <Opening title="Phase Portraits">
        Two kinds of squirrel eat the same nuts. Who will be left in a hundred years? One picture can hold the answer for every possible start at once, and it often shows a watershed where the answer flips.
      </Opening>

      <Part title="Rivals" intro="Drag the start across the white line and watch the winner change. Then make the rivals gentler." demo={<PhasePortraitDemo />} minHeight={1150}>
        <Prose>
          Put the number of one species along the first axis and of the other along the second. A point is now the state of the whole forest, and the law gives it a direction to move. Time does not appear in the picture. All futures do.
        </Prose>
        <Prose>
          On the dashed lines one of the two numbers stands still for a moment. They are called nullclines. Where two of them cross, both stand still, and that is a point of rest. Between them you know whether each number goes up or down, and this alone often tells how the story ends.
        </Prose>
        <Fact name="Paths do not cross">
          Let x′ = F(x) with F continuously differentiable. Through each point of the plane runs exactly one path. Two paths either have no point in common or are the same.
        </Fact>
        <Prose>
          At a saddle two paths run in, and all their neighbours are turned away to one side or the other. Together those two paths form the watershed. A forest, a lake or a fire that has <ModuleLink href="/partial-differential-equations/fires-fronts-and-pulses">two places to settle</ModuleLink> has such a border too.
        </Prose>
      </Part>

      <Part title="A Switch Made of Two Genes" intro="Give the cells a short pulse of one chemical. What do they do when it is gone?" demo={<GeneSwitchDemo />} minHeight={1250}>
        <Prose>
          Each gene makes a protein that blocks the other gene. If one has the upper hand, it keeps the other down, and so keeps its own advantage. That makes two lasting states, and a cell can be flipped between them. It is a memory of one bit in a living thing.
        </Prose>
        <Formula>x′ = a/(1 + y<sup>n</sup>) − x, &nbsp; y′ = a/(1 + x<sup>n</sup>) − y</Formula>
        <Fact name="Sharpness is needed">
          For n = 1 and every a &gt; 0 this law has exactly one point of rest with x, y &gt; 0, and it draws in all paths there. For n = 2 there are two lasting states exactly if a &gt; 2.
        </Fact>
        <Drawer title="Why a = 2 is the limit for n = 2">
          <p>By symmetry there is always a point of rest with x = y, where x(1 + x²) = a. The slope of each curve there is −2x²/(1 + x²) in size. Two further crossings appear when this passes 1 in size, which happens at x = 1, so at a = 2.</p>
          <p>For larger a the other two crossings are at the solutions of xy = 1 and x + y = a. You can check this by putting y = 1/x into the first equation: it becomes ax²/(1 + x²) = x, or x² − ax + 1 = 0.</p>
        </Drawer>
      </Part>

      <Part title="The Whole Plane in a Disc" intro="The rim is infinity. Send a path out there and see where it arrives." demo={<WholePlaneDemo />} minHeight={1200}>
        <Prose>
          A window shows only a part of the plane, and paths leave it. Henri Poincaré found a way to draw all of it. Lay the plane on top of a ball, look at each point from the centre of the ball, and mark where your line of sight meets the ball’s surface. Seen from above, the upper half of the ball is a disc, and its rim stands for infinity.
        </Prose>
        <Fact name="Flow at infinity">
          Let x′ = f(x, y), y′ = g(x, y) with polynomials f and g whose largest degree is d. On Poincaré’s disc, after multiplying the speed by the positive factor (1 + x² + y²)<sup>−(d−1)/2</sup>, the law extends smoothly to the rim, and the rim is made of whole paths. If (cos θ, sin θ) is at rest there, so is the opposite point.
        </Fact>
        <Prose>
          On this map one can ask how many loops a polynomial law can have altogether, without worrying about anything hiding far away. That is part of a problem that David Hilbert posed in 1900. It is told in <Link href="/diff-equations/nonlinear" className={LINK}>Living Systems and Limit Cycles</Link>.
        </Prose>
      </Part>

      <Closing points={[
        'One picture of the plane of states holds every future of a system with two unknowns.',
        'The paths into a saddle form the watershed between two outcomes.',
        'Two lasting states and a border between them make a memory.',
        'Infinity can be drawn as a rim, with its own points of rest.',
      ]}>
        <Link href="/diff-equations/stability" className={LINK}>Stability</Link> for a closer look at points of rest, <Link href="/diff-equations/linear-systems" className={LINK}>Linear Systems</Link> for the pictures near them, <ModuleLink href="/game-theory">Game Theory</ModuleLink> for strategies that compete like species, and <ModuleLink href="/chaos/the-shape-of-motion">The Shape of Motion</ModuleLink> for three dimensions.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
