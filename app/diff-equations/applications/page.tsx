import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { OrbitMechanicsDemo } from '@/components/DiffEquations/Uses/OrbitMechanicsDemo';
import { PursuitDemo } from '@/components/DiffEquations/Uses/PursuitDemo';
import { SIRModelDemo } from '@/components/DiffEquations/Uses/SIRModelDemo';

export const metadata: Metadata = {
  title: 'Epidemics, Slingshots and Pursuit | Differential Equations | MathAtlas',
  description: 'Draw how much contact people have and hold back an epidemic, borrow speed from Jupiter to leave the solar system, and run from a dog that always runs straight at you.',
};

export default function ApplicationsPage() {
  return (
    <DiffEquationsPageLayout slug="applications">
      <Opening title="Epidemics, Slingshots and Pursuit">
        Can you stop an epidemic, or only delay it? How does a spacecraft leave the solar system with too little fuel? And how long can a hare escape a faster dog? Three stories, and each is a law of change with a few letters in it.
      </Opening>

      <Part title="Hold Back an Epidemic" intro="Draw how much contact people have through the year. Keep the curve under the line, and look at who is spared in the end. This is a model, not advice." demo={<SIRModelDemo />} minHeight={1500}>
        <Prose>
          Sort everyone into three groups: those who can still catch the disease, those who are infectious, and those who have had it. New cases need a meeting of the first two. William Kermack and Anderson McKendrick published these equations in 1927.
        </Prose>
        <Formula>S′ = −βSI, &nbsp; I′ = βSI − γI, &nbsp; R′ = γI, &nbsp; R<sub>0</sub> = β/γ</Formula>
        <Fact name="Threshold and final size">
          Let S, I and R be shares of the population, with constant β, γ &gt; 0. I grows exactly as long as R<sub>0</sub>S &gt; 1. Let R<sub>0</sub> &gt; 1, and let an outbreak start with S close to 1 and very few cases. The share S<sub>∞</sub> that is never infected is then close to the solution below 1 of ln S<sub>∞</sub> = −R<sub>0</sub>(1 − S<sub>∞</sub>). It is always above 0.
        </Fact>
        <Prose>
          Growth stops once a share of 1 − 1/R<sub>0</sub> is immune. But an epidemic without brakes runs past that point, because so many are infectious at that moment. This is why a brake can lower the final number as well as the peak, and why its timing matters. A brake that is hard and early only postpones the wave unless a vaccine arrives meanwhile.
        </Prose>
        <Drawer title="What the model leaves out">
          <p>It mixes everyone evenly, like molecules in a gas. Real people live in households, meet the same faces and differ a great deal in how many others they infect. Immunity can fade and germs change. People also react to the news, so contact is not a curve that somebody draws. Models used for decisions include such things, and still come with wide margins.</p>
          <p>On a network of contacts the threshold can look quite different. <ModuleLink href="/graph-theory/spreading">Graph Theory</ModuleLink> shows how.</p>
        </Drawer>
      </Part>

      <Part title="Borrow Speed from Jupiter" intro="The craft starts too slowly to escape the Sun. Change the day of launch a little and see how it leaves all the same." demo={<OrbitMechanicsDemo />} minHeight={1450}>
        <Prose>
          Without Jupiter, the energy of the craft would stay as it is, and an ellipse would bring it back. Near the planet the trade is simple if you look at it from the planet: the craft falls in, swings round and leaves as fast as it came. But the planet itself moves at 13 kilometres a second. Seen from the Sun, the turn can add a good part of that.
        </Prose>
        <Fact name="Energy decides the shape">
          For a small body that feels only the Sun’s gravity GM/r², the energy E = v²/2 − GM/r is constant. The orbit is bounded exactly if E &lt; 0, and the body escapes if E ≥ 0. So the speed of escape at distance r is √(2GM/r), about 42.1 km/s where the Earth is.
        </Fact>
        <Prose>
          With a moving planet there are three bodies, and no formula gives the path. The computer follows it with steps that become short near Jupiter. Michael Minovitch worked out such flights from 1961 on. Mariner 10 used Venus to reach Mercury in 1974, and the two Voyagers used Jupiter to leave for good. For orbits themselves, see <ModuleLink href="/classical-mechanics/gravity-and-orbits">Gravity and Orbits</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Run from the Dog" intro="Two equally fast dogs, one that chases and one that plans. Then be the hare yourself." demo={<PursuitDemo />} minHeight={950}>
        <Prose>
          A dog that always runs straight at its target obeys a differential equation: its velocity points from here to there. Pierre Bouguer solved the case of a target on a straight line in 1732. A dog that plans ahead needs no such equation. It runs straight to the meeting point, and the hare gets only dk/√(1 − k²) far.
        </Prose>
        <Fact name="How far the hare gets">
          Let the hare start at distance d from the dog and run at a right angle to the line between them, with a constant speed that is k times the dog’s. If 0 &lt; k &lt; 1, the dog catches the hare after the hare has run dk/(1 − k²). If k ≥ 1, it never does.
        </Fact>
        <Drawer title="Dogs in a ring">
          <p>Place n dogs at the corners of a regular polygon with side s, each chasing the next at the same speed. By symmetry they always form a smaller, turned copy of the polygon. The gap between neighbours closes at the constant rate v(1 − cos(2π/n)). So they meet in the middle after each has run s/(1 − cos(2π/n)). For a square this is just s.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'An epidemic grows as long as one case infects more than one other, and overshoots that point if nothing slows it.',
        'A planet can lend a craft speed, though in the planet’s own view the craft leaves as fast as it came.',
        'A pursuer that only looks at where you are takes a longer way than it must.',
      ]}>
        <Link href="/diff-equations/numerical" className={LINK}>Numerical Methods</Link> for how the paths are computed, <Link href="/diff-equations/nonlinear" className={LINK}>Living Systems</Link> for foxes and rabbits, <ModuleLink href="/statistics">Statistics</ModuleLink> for fitting models to counts, and <ModuleLink href="/game-theory">Game Theory</ModuleLink> for a dog that thinks ahead.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
