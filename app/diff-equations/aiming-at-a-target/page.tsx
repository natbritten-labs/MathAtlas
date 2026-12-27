import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { CannonDemo } from '@/components/DiffEquations/Targets/CannonDemo';
import { DialTheNoteDemo } from '@/components/DiffEquations/Targets/DialTheNoteDemo';
import { RulerDemo } from '@/components/DiffEquations/Targets/RulerDemo';

export const metadata: Metadata = {
  title: 'Aiming at a Target | Differential Equations | MathAtlas',
  description: 'Throw through wind and drag, press a ruler until new shapes appear out of nothing, and turn a dial until a string of uneven thickness fits between its ends.',
};

export default function AimingAtATargetPage() {
  return (
    <DiffEquationsPageLayout slug="aiming-at-a-target">
      <Opening title="Aiming at a Target">
        If you know the start of a throw, its law tells you the end. But mostly you know where the ball should land and ask how to throw it. Turn the question round like this, and suddenly there can be two answers, or none.
      </Opening>

      <Part title="Throw Through the Wind" intro="Turn the aim and look at the miss. Then let the computer correct the aim step by step." demo={<CannonDemo />} minHeight={1350}>
        <Prose>
          A condition at the end of the flight says nothing direct about its beginning. The way out is the one that every child uses: throw, see how far you miss, and correct. Mathematicians call this the shooting method. It turns a problem with two ends into the search for a zero of one function, the miss.
        </Prose>
        <Fact kind="Fact" name="Two ends promise nothing">
          For a law x″ = f(t, x, x′) with f continuously differentiable, the starting place and speed always give exactly one solution, at least for a short time. A starting place and an end place may allow one solution, several, infinitely many or none. For x″ = −x with x(0) = 0, the end x(π) = 0 allows infinitely many and the end x(π) = 1 allows none.
        </Fact>
        <Prose>
          The same search leads a spacecraft to a planet. There the target moves as well, as in <Link href="/diff-equations/applications" className={LINK}>Epidemics, Slingshots and Pursuit</Link>.
        </Prose>
      </Part>

      <Part title="Press a Ruler" intro="Press harder and harder. At exactly one load the straight ruler stops being the only answer." demo={<RulerDemo />} minHeight={1150}>
        <Prose>
          Stand a thin ruler on the table and press down on it. At first nothing happens. Then, all at once, it bows out to one side. The law of bending and the two hinged ends always allow the straight shape. Above a certain load they allow others too, and the straight one can no longer hold.
        </Prose>
        <Formula>θ″ + (F/B) sin θ = 0, &nbsp; θ′(0) = θ′(L) = 0, &nbsp;&nbsp; F<sub>crit</sub> = π²B/L²</Formula>
        <Fact name="Euler’s buckling load">
          Let a thin, straight, unstretchable strip of length L and bending stiffness B be pressed between hinged ends with force F, and let it bend in one plane only. If F ≤ π²B/L², the straight shape is the only one at rest. For each whole number n with n²π²B/L² &lt; F there are two bent shapes with n arches, mirror images of each other.
        </Fact>
        <Prose>
          The angle along the ruler obeys the same equation as a pendulum in time. An arch of the ruler is half a swing. Leonhard Euler described all these curves in 1744, and his load still decides how slender a column may be. How answers can split in two at one value is the topic of <Link href="/diff-equations/bifurcations" className={LINK}>Bifurcations</Link>.
        </Prose>
      </Part>

      <Part title="Dial the Note" intro="Turn the dial until the far end comes out at zero. Then draw a string of another thickness." demo={<DialTheNoteDemo />} minHeight={1250}>
        <Prose>
          A string is tied down at both ends. Start its shape at one end, with a pitch of your choice, and let the law draw the rest. For most pitches it misses the other end. Those that fit are the notes of the string, and there is no choice in the matter: they come in a list, first, second, third and so on.
        </Prose>
        <Formula>y″ + λ ρ(x) y = 0, &nbsp; y(0) = y(1) = 0</Formula>
        <Fact name="Sturm and Liouville">
          Let ρ be continuous and positive on [0, 1]. The problem above has non-zero solutions exactly for a sequence 0 &lt; λ<sub>1</sub> &lt; λ<sub>2</sub> &lt; … that tends to infinity. The solution for λ<sub>k</sub> is unique up to a factor and has exactly k − 1 zeros inside the interval.
        </Fact>
        <Drawer title="Counting zeros finds the notes">
          <p>Raise λ and the string curves more, so its zeros move towards the start and new ones come in at the far end. Each time one comes in, the far end is exactly at zero, and that is a note. So the number of zeros on the way tells how many notes lie below the present pitch. The computer uses this count to find note k without missing any. Charles-François Sturm published the idea in 1836.</p>
          <p>The shapes for different notes are independent of each other in a precise sense: the integral of ρ times their product is zero. Any start of the string is a mixture of them, as in <ModuleLink href="/fourier">Fourier Analysis</ModuleLink>. In quantum mechanics the same theorem gives the energy levels of a particle on a line.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'With conditions at two ends there can be no solution, one, or many.',
        'Shooting turns such a problem into aiming: try, look at the miss, correct.',
        'A pressed ruler gains new shapes at Euler’s load and at 4, 9, 16, … times that load.',
        'The k-th note of any string has k − 1 crossings between its ends.',
      ]}>
        <Link href="/diff-equations/when-the-future-forks" className={LINK}>When the Future Forks</Link> for starts that do not decide the future, <Link href="/diff-equations/power-series-solutions" className={LINK}>Power-Series Solutions</Link> for the notes of a hanging chain, <ModuleLink href="/quantum-mechanics">Quantum Mechanics</ModuleLink> for energy levels, and <ModuleLink href="/linear-algebra/symmetric-matrices">Symmetric Matrices</ModuleLink> for the same theorem with finitely many numbers.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
