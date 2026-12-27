import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { BroomDemo } from '@/components/DiffEquations/Balance/BroomDemo';
import { HoldTheDroneDemo } from '@/components/DiffEquations/Balance/HoldTheDroneDemo';
import { KapitzaDemo } from '@/components/DiffEquations/Balance/KapitzaDemo';

export const metadata: Metadata = {
  title: 'Balancing Acts | Differential Equations | MathAtlas',
  description: 'Balance a broom by hand, then by placing four eigenvalues. Hold a pendulum upside down by shaking its pivot, and tune the controller of a drone.',
};

export default function BalancingActsPage() {
  return (
    <DiffEquationsPageLayout slug="balancing-acts">
      <Opening title="Balancing Acts">
        Can you balance a broom on your palm? Then you are solving a differential equation, several times a second. Left alone, the broom falls. With the right push at the right moment, falling becomes standing. Changing a law so that it does what you want is called control.
      </Opening>

      <Part title="Balance the Broom" intro="Watch the rule do it. Then switch to “Balance it yourself” and drag the cart." demo={<BroomDemo />} minHeight={1450}>
        <Prose>
          A standing broom is at rest, but only just: any lean grows, e-fold in about a quarter of a second for a broom of one metre. A controller measures four numbers, multiplies each by a fixed factor and pushes the cart by the total. This feeds the state back into the law and so makes a new law.
        </Prose>
        <Formula>s′ = A s + B F, &nbsp; F = −K s &nbsp; ⟹ &nbsp; s′ = (A − BK) s</Formula>
        <Prose>
          Whether small leans fade is decided by the eigenvalues of A − BK, four numbers in the complex plane. If all of them lie on the side where the real part is negative, the broom stands. The remarkable thing is that you may choose where they lie.
        </Prose>
        <Fact name="Pole placement">
          Let A be an n × n matrix and B a column, both real. If B, AB, …, A<sup>n−1</sup>B are linearly independent, then for every choice of n complex numbers that contains the conjugate of each of its members there is a real row K for which A − BK has exactly these eigenvalues.
        </Fact>
        <Prose>
          In practice the price of quick eigenvalues is a strong push, and a late answer spoils the best of them. This is why a pencil cannot be balanced by hand while a broom can: the pencil falls faster than you can react. A rocket on its launch pad is balanced in the same way, by turning its engines. A computer can also find such a rule by trial and error, as in <ModuleLink href="/reinforcement-learning/policy-gradients">Policy Gradients</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Balance Without Watching" intro="This pendulum stands on its head because its pivot shakes. Shake it more slowly. When does it fall?" demo={<KapitzaDemo />} minHeight={1150}>
        <Prose>
          Andrew Stephenson worked this out in 1908, and Pyotr Kapitza explained and demonstrated it in 1951. Nothing here watches the pendulum. The pivot moves up and down in the same way whatever happens. Yet averaged over one shake, a leaning pendulum is pushed back towards the line of the shaking.
        </Prose>
        <Formula>upright holds, for fast and small shaking, if &nbsp; a²ω² &gt; 2 g l</Formula>
        <Prose>
          Here a is how far the pivot moves from its middle, ω is 2π times the shakes per second, and l is the length. The dashed curve shows this condition. The coloured map does not rely on averages. It follows small leans exactly through one shake, and for very high shaking it finds a second border that the simple formula does not know.
        </Prose>
        <Drawer title="How one shake decides for ever">
          <p>For small leans the equation is linear, with a coefficient that repeats itself after every shake. Gaston Floquet showed in 1883 what this means. Follow two different starts through one shake, and write the results as the columns of a matrix. Every further shake multiplies by the same matrix. So the lean dies away exactly if both eigenvalues of this matrix are smaller than 1 in size. The map tests this for each of its small cells.</p>
        </Drawer>
      </Part>

      <Part title="Hold a Drone Steady" intro="The drone hangs too low and does not know why. Which of the three terms can fix that?" demo={<HoldTheDroneDemo />} minHeight={1200}>
        <Prose>
          Most controllers in the world, in ovens, ships and hard disks, use only three terms. P reacts to the error now, D to how fast it changes, and I to all the error so far. Nicolas Minorsky analysed the three together in 1922, for the automatic steering of ships.
        </Prose>
        <Formula>push = P·e + I·∫e dt + D·e′ &nbsp;&nbsp; (e = height asked for − height)</Formula>
        <Prose>
          Without I, a steady load leaves a steady error: the drone must be a little too low to call up the extra lift. The integral goes on growing until the error is gone. But too much of anything makes the drone swing, since its rotors answer late. The same thing happens when you wait too long for warm water, in the <Link href="/diff-equations/stability" className={LINK}>shower</Link> of the lesson on stability.
        </Prose>
      </Part>

      <Closing points={[
        'Feedback puts the state back into the law and so turns it into a new law.',
        'For most linear systems you can put the eigenvalues wherever you like. A strong push and quick eyes are the price.',
        'A fast shake can hold a pendulum upright without any feedback at all.',
      ]}>
        <Link href="/diff-equations/stability" className={LINK}>Stability</Link> for why eigenvalues decide, <ModuleLink href="/chaos/taming-chaos">Taming Chaos</ModuleLink> for control with tiny pushes, and <ModuleLink href="/reinforcement-learning/policy-gradients">Policy Gradients</ModuleLink> for a machine that learns to balance.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
