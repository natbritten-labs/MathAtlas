import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { CuspDemo } from '@/components/DiffEquations/Bifurcations/CuspDemo';
import { HopfBifurcationDemo } from '@/components/DiffEquations/Bifurcations/HopfBifurcationDemo';
import { PaintTheRestsDemo } from '@/components/DiffEquations/Bifurcations/PaintTheRestsDemo';

export const metadata: Metadata = {
  title: 'Bifurcations | Differential Equations | MathAtlas',
  description: 'Walk over a folded surface and fall off its edge, type a law and see its points of rest split, and turn up the supply until a beaker of chemicals starts to tick.',
};

export default function BifurcationsPage() {
  return (
    <DiffEquationsPageLayout slug="bifurcations">
      <Opening title="Bifurcations">
        Turn a knob slowly and most things change slowly. But a strip of plastic snaps, a lake turns green, a still mixture starts to beat. How can a smooth law, under a smooth change, make something happen all at once?
      </Opening>

      <Part title="Off the Edge" intro="Watch the ball walk over the fold and fall. Then take the point yourself and find a way back without a jump." demo={<CuspDemo />} minHeight={1450}>
        <Prose>
          Each pair of settings has its points of rest. Put them all together and they form a surface with a fold in it. The upper and the lower sheet hold, and the middle one gives way. Where a sheet ends the state has nowhere to stay, and it drops to the other sheet.
        </Prose>
        <Formula>x′ = a + bx − x³, &nbsp; two states hold where 27a² &lt; 4b³</Formula>
        <Prose>
          To undo a jump it is not enough to go back a little. You must go on to the other edge, and this is called hysteresis. But there is also a way round the tip of the wedge, from one sheet to the other, without any jump at all.
        </Prose>
        <Fact name="The cusp">
          Let x′ = f(x, a, b) be smooth with a point of rest where f<sub>x</sub> = f<sub>xx</sub> = 0 and f<sub>xxx</sub> &lt; 0, and let the gradients of f and f<sub>x</sub> in the two settings be linearly independent there. Then smooth changes of the settings and of x, and of the speed by a positive factor, turn the law near that point into x′ = a + bx − x³.
        </Fact>
        <Prose>
          So this one surface stands for a great many things. In the 1970s René Thom and Christopher Zeeman made such shapes famous as catastrophe theory, and some of the uses in the social sciences went further than the evidence did.
        </Prose>
      </Part>

      <Part title="Paint a Law’s Points of Rest" intro="Pick a law, or type your own with a setting r. Each ring marks a place where something changes." demo={<PaintTheRestsDemo />} minHeight={1300}>
        <Prose>
          With one setting the whole story fits into a picture. Blue is where x grows, orange is where it falls, and between them run the lines of rest. In most laws with one setting, points of rest can appear and vanish only in pairs. That is the first example, the fold.
        </Prose>
        <Fact name="The fold">
          Let f be smooth with f = 0, f<sub>x</sub> = 0, f<sub>r</sub> ≠ 0 and f<sub>xx</sub> ≠ 0 at a point (x<sub>0</sub>, r<sub>0</sub>). Then near that point x′ = f(x, r) has two points of rest for r on one side of r<sub>0</sub>, one of them stable and one unstable, and none for r on the other side.
        </Fact>
        <Prose>
          One rest that splits into three needs a perfect balance between x and −x. The fourth example adds a push of 1/20, and the fork comes apart into a smooth line and a fold. Real forks are always a little broken in this way. The last example has a trap: the still state holds until r = 0, but then the only place left to go is far away.
        </Prose>
        <Prose>
          What happens when a slow change drives a noisy system towards such an edge, and whether one can be warned, is a topic of <ModuleLink href="/chaos/tipping-points">Tipping Points</ModuleLink>.
        </Prose>
      </Part>

      <Part title="A Beaker That Ticks" intro="Raise the supply slowly past the critical value. Then add a drop, just before the edge and just after." demo={<HopfBifurcationDemo />} minHeight={1350}>
        <Prose>
          Here no point of rest appears or disappears. The steady mixture stays, but it stops holding, and a small loop grows out of it. At the edge a pair of complex eigenvalues crosses from the stable half of the plane to the unstable one.
        </Prose>
        <Fact name="Hopf bifurcation">
          Let a smooth law in the plane depend smoothly on r and have a point of rest whose eigenvalues α(r) ± iω(r) satisfy α(0) = 0, ω(0) ≠ 0 and α′(0) &gt; 0. If a certain number computed from the second and third derivatives there is negative, then for small r &gt; 0 there is a stable loop around the point of rest, with a size that grows like √r.
        </Fact>
        <Prose>
          If that number is positive the loop is unstable and lies on the other side, and the system jumps away when the edge is reached. In the Brusselator it is negative for every a. When Boris Belousov found a real mixture that beats, around 1951, journals refused his report, because such a thing was thought to be impossible. He was right: energy stored in the mixture pays for the beat, and it stops when that is used up.
        </Prose>
      </Part>

      <Closing points={[
        'Points of rest move smoothly with the settings, except at special values.',
        'In a fold two of them meet and vanish, and the state must jump. The way back can be a different one.',
        'In a Hopf bifurcation a steady state gives way to a beat.',
      ]}>
        <Link href="/diff-equations/growth-and-limits" className={LINK}>Growth and Its Limits</Link> for a fishery that falls off such an edge, <Link href="/diff-equations/nonlinear" className={LINK}>Living Systems and Limit Cycles</Link> for loops far from any edge, and <ModuleLink href="/economic-geography/core-and-periphery">Core and Periphery</ModuleLink> for regions that split into rich and poor.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
