import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { CoatDemo } from '@/components/PartialDifferentialEquations/Patterns/CoatDemo';
import { GrowingSkinDemo } from '@/components/PartialDifferentialEquations/Patterns/GrowingSkinDemo';
import { LeopardSpotsDemo } from '@/components/PartialDifferentialEquations/Patterns/LeopardSpotsDemo';
import { RuleMapDemo } from '@/components/PartialDifferentialEquations/Patterns/RuleMapDemo';

export const metadata: Metadata = {
  title: 'Patterns from Nothing | Partial Differential Equations | MathAtlas',
  description: 'Grow leopard spots out of nothing, put a coat on an animal, stretch the skin while it forms, and explore a map of living patterns.',
};

export default function PatternsFromNothingPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="patterns-from-nothing">
      <Opening title="Patterns from Nothing">
        An embryo starts as a ball of cells that all look alike. Later the animal has spots, stripes and fingers. If everything begins the same everywhere, who decides where a spot goes?
      </Opening>

      <Part title="Leopard Spots" intro="Watch spots come out of an almost even skin. Then drag the point across the map, and slow the partner down until nothing grows." demo={<LeopardSpotsDemo />} minHeight={1350}>
        <Prose>
          In 1952 Alan Turing published an answer. Take two substances that react with each other and spread. Without spreading, the mixture settles down. Spreading alone smooths everything. Yet both together can drive the mixture away from evenness. Where a little more of the first happens to be, it makes more of itself, and also a partner that holds it back. If the partner spreads much faster, it leaves the spot and holds back the surroundings instead.
        </Prose>
        <Formula>u<sub>t</sub> = Δu + f(u, v), &nbsp; v<sub>t</sub> = dΔv + g(u, v)</Formula>
        <Fact kind="Theorem" name="Turing’s conditions">
          Let the mixture have an even state at rest, and let f<sub>u</sub>, f<sub>v</sub>, g<sub>u</sub> and g<sub>v</sub> be the derivatives there. On an endless plane, the even state is stable without spreading but unstable with it exactly if f<sub>u</sub> + g<sub>v</sub> &lt; 0, D = f<sub>u</sub>g<sub>v</sub> − f<sub>v</sub>g<sub>u</sub> &gt; 0, and d·f<sub>u</sub> + g<sub>v</sub> &gt; 2√(dD). (Where the last two sides are equal, it is just at the edge.)
        </Fact>
        <Prose>
          The first and third conditions together rule out d = 1. Two substances that spread equally fast make no pattern of this kind. The same small calculation says which ripple grows fastest, and with it the distance between spots. The demo measures that distance in the finished skin.
        </Prose>
        <Drawer title="Where the conditions come from">
          <p>Close to the even state, a ripple with wavenumber k grows like e<sup>σt</sup>, where σ is an eigenvalue of the matrix with rows (f<sub>u</sub> − k<sup>2</sup>, f<sub>v</sub>) and (g<sub>u</sub>, g<sub>v</sub> − dk<sup>2</sup>). Its trace is f<sub>u</sub> + g<sub>v</sub> − (1 + d)k<sup>2</sup>, which is negative for all k if it is for k = 0. So growth needs a negative determinant.</p>
          <p>The determinant is h(k<sup>2</sup>) = d k<sup>4</sup> − (d f<sub>u</sub> + g<sub>v</sub>)k<sup>2</sup> + D. It is a parabola in k<sup>2</sup>, positive at 0. It dips below zero for some k<sup>2</sup> &gt; 0 exactly if d f<sub>u</sub> + g<sub>v</sub> is positive and its square is larger than 4dD.</p>
        </Drawer>
      </Part>

      <Part title="A Coat on an Animal" intro="Grow the coat on a small animal and on a large one. Follow the spots down the tail, and touch the skin to disturb them." demo={<CoatDemo />} minHeight={1000}>
        <Prose>
          A pattern with a fixed spacing must fit the skin it grows on. On a belly there is room for many spots side by side. On a thin tail there is room for only one, and a spot that meets itself on the other side is a ring. James Murray pointed out in the 1980s that this model gives spotted animals with striped tails, and never striped animals with spotted tails.
        </Prose>
        <Prose>
          That is a nice agreement, and it is not proof. Nobody has isolated two such substances in the skin of a leopard. Read the figure as what the equation does, and not as how cats are made.
        </Prose>
      </Part>

      <Part title="A Skin That Grows" intro="Let the strip grow everywhere, then only at its end. Follow single stripes downwards through time." demo={<GrowingSkinDemo />} minHeight={1050}>
        <Prose>
          Here is a way to tell a living pattern from a painted one. Paint would stretch with the skin. In 1995 Shigeru Kondo and Rihito Asai filmed young angelfish. As the fish grew, new stripes came in between the old ones, and the spacing stayed the same.
        </Prose>
        <Prose>
          Since then the picture has become richer. In zebrafish, laser experiments published in 2009 showed that the stripes come from two kinds of pigment cell that act on each other at short and at long range. The arithmetic is Turing’s, but the messengers are not two substances that drift through the skin: much of it is contact between cells. Interactions of this kind have also been reported for the spacing of hair and for the digits of mice. In a glass dish, with chemicals chosen for the purpose, Turing’s patterns have been made since 1990.
        </Prose>
      </Part>

      <Part title="A Map of All Rules" intro="Tap a place on the map that looks alive, then grow its rule in a dish of its own." demo={<RuleMapDemo />} minHeight={1100}>
        <Prose>
          In this family u is food and v eats it, and two eaters are needed for each bite. Peter Gray and Stephen Scott studied the reaction in the 1980s. John Pearson mapped its patterns on a computer in 1993, and a year later a group in Austin saw spots that grow and divide in a real reaction.
        </Prose>
        <Prose>
          These patterns do not start from Turing’s instability. The empty dish is stable, and only a large enough dose of the eater gets anything going. After that the spots behave as if they were alive, although they are nothing but two numbers at every point and a rule about neighbours.
        </Prose>
      </Part>

      <Closing points={[
        'Two substances that spread at different speeds can turn an even mixture into a pattern.',
        'The spacing is set by the mixture, and the shape and size of the skin decide what fits.',
        'In animals the idea has support, but the actors are often cells and not drifting substances.',
      ]}>
        <Link href="/partial-differential-equations/fires-fronts-and-pulses" className={LINK}>Fires, Fronts and Pulses</Link> for reactions that travel, <ModuleLink href="/cellular-automata/patterns-in-nature">Patterns in Nature</ModuleLink> for spots from simple cells, <ModuleLink href="/cellular-automata/smooth-worlds">Smooth Worlds</ModuleLink> for more creatures in a dish, and <ModuleLink href="/diff-equations/stability">Stability</ModuleLink> for the test behind Turing’s sum.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
