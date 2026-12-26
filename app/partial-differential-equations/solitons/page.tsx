import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { PartialDifferentialEquationsPageLayout } from '@/components/PartialDifferentialEquations/PartialDifferentialEquationsPageLayout';
import { Closing, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/PartialDifferentialEquations/shared/Part';
import { BreakBumpDemo } from '@/components/PartialDifferentialEquations/Solitons/BreakBumpDemo';
import { CollideDemo } from '@/components/PartialDifferentialEquations/Solitons/CollideDemo';
import { PendulumsDemo } from '@/components/PartialDifferentialEquations/Solitons/PendulumsDemo';

export const metadata: Metadata = {
  title: 'Solitons | Partial Differential Equations | MathAtlas',
  description: 'Send a tall wave through a short one, break any hump into the solitons inside it, and twist a row of pendulums.',
};

export default function SolitonsPage() {
  return (
    <PartialDifferentialEquationsPageLayout slug="solitons">
      <Opening title="Solitons">
        In August 1834 John Scott Russell saw a boat stop in a canal near Edinburgh. The heap of water at its bow went on without it, and he followed it on horseback for more than a mile. Why did it not fall apart, as waves do?
      </Opening>

      <Part title="One Overtakes the Other" intro="Let the tall wave catch the short one. Keep an eye on the dashed lines. Then tap the water to add waves." demo={<CollideDemo />} minHeight={1350}>
        <Prose>
          Two effects are at war in shallow water. High parts run faster than low ones, so a wave steepens. And ripples of different lengths run at different speeds, so it spreads out. Joseph Boussinesq in 1877, and Diederik Korteweg and Gustav de Vries in 1895, found the equation in which the two can balance.
        </Prose>
        <Formula>u<sub>t</sub> + 6uu<sub>x</sub> + u<sub>xxx</sub> = 0</Formula>
        <Fact kind="Fact" name="The lone wave">
          For every κ &gt; 0, u = 2κ<sup>2</sup> sech<sup>2</sup>(κ(x − 4κ<sup>2</sup>t)) solves the equation on the whole line. It is 2κ<sup>2</sup> high, about 1/κ wide, and runs at speed 4κ<sup>2</sup>. Taller waves are narrower and faster.
        </Fact>
        <Prose>
          The equation is not linear, so two solutions may not be added. You would expect a meeting to leave wreckage. There is none. Both waves come out with their old heights, and the only trace is a jump in position. With κ<sub>1</sub> &gt; κ<sub>2</sub> the tall one gains (1/κ<sub>1</sub>)·log((κ<sub>1</sub> + κ<sub>2</sub>)/(κ<sub>1</sub> − κ<sub>2</sub>)), and the short one loses the same logarithm divided by κ<sub>2</sub>.
        </Prose>
      </Part>

      <Part title="What Is Hidden in a Hump" intro="Draw any hump. The dashed lines foretell the heights of the waves it will break into." demo={<BreakBumpDemo />} minHeight={1200}>
        <Prose>
          In 1965 Norman Zabusky and Martin Kruskal watched a cosine break up into such waves on a computer, and coined the word soliton. Two years later Clifford Gardner, John Greene, Kruskal and Robert Miura found out why it works. Turn the hump upside down and treat it as a well for a quantum particle. As the water moves the well changes, but its energy levels do not.
        </Prose>
        <Fact kind="Theorem" name="Solitons are energy levels">
          Let u at time 0 be smooth on the whole line and fall off rapidly at both ends. Each negative energy −κ<sup>2</sup> of the equation −ψ″ − uψ = Eψ belongs to one soliton of height 2κ<sup>2</sup>, and there are finitely many. As t grows, the solution separates into these solitons, tallest in front, and ripples that run the other way and die down.
        </Fact>
        <Prose>
          So a nonlinear equation is solved by a detour through linear ones: read off the levels and the scattering of the well, let them evolve by a trivial rule, and build the water back up. The levels give infinitely many quantities that never change, and that is what forbids the wreckage.
        </Prose>
      </Part>

      <Part title="Twists That Cannot Be Undone" intro="Turn the first pendulum once right round. Then send a twist against an opposite one." demo={<PendulumsDemo />} minHeight={1150}>
        <Prose>
          Hang pendulums on a rubber band. Each is pulled down by gravity and dragged along by its neighbours, and the angle φ obeys the sine-Gordon equation, φ<sub>tt</sub> = φ<sub>xx</sub> − sin φ. Here a soliton is one full twist of the band.
        </Prose>
        <Prose>
          What protects it is not balance but counting. Far out on both sides the pendulums hang down, so the angle there is a whole number of turns. A whole number cannot change little by little. The twist can move, or meet its opposite, and in no other way can it disappear from an endless band.
        </Prose>
        <Prose>
          Solitons are more than a curiosity. Pulses of light in glass fibres can hold together by a similar balance, described by a relative of Schrödinger’s equation, and twists like these occur in magnets and superconducting junctions.
        </Prose>
      </Part>

      <Closing points={[
        'A soliton is a wave whose steepening and spreading balance exactly.',
        'Solitons pass through each other and only shift their places.',
        'How many solitons a hump holds is a question about quantum energy levels.',
      ]}>
        <Link href="/partial-differential-equations/laws-about-neighbours" className={LINK}>Laws About Neighbours</Link> for what u<sub>xxx</sub> does alone, <Link href="/partial-differential-equations/traffic-and-shocks" className={LINK}>Traffic Jams and Shocks</Link> for steepening without a rival, <ModuleLink href="/quantum-mechanics/trapped-particles">Trapped Particles</ModuleLink> for levels in a well, and <ModuleLink href="/waves-and-optics/dispersion-and-colour">Dispersion and Colour</ModuleLink> for waves that spread out.
      </Closing>
    </PartialDifferentialEquationsPageLayout>
  );
}
