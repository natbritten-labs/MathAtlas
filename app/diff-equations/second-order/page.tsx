import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { DrawnRoadDemo } from '@/components/DiffEquations/Springs/DrawnRoadDemo';
import { SpringMassDemo } from '@/components/DiffEquations/Springs/SpringMassDemo';
import { TwoSolutionsDemo } from '@/components/DiffEquations/Springs/TwoSolutionsDemo';

export const metadata: Metadata = {
  title: 'Second-Order Equations and Oscillators | Differential Equations | MathAtlas',
  description: 'Drag two roots in the complex plane and feel a spring turn stiff, soft or sticky. Draw a road and drive a car over it, and mix all solutions from two.',
};

export default function SecondOrderPage() {
  return (
    <DiffEquationsPageLayout slug="second-order">
      <Opening title="Second-Order Equations and Oscillators">
        A guitar string, a car on its springs and a door that closes by itself all obey one short equation. Two numbers decide whether the thing rings, rocks or creeps. Where can you see those numbers?
      </Opening>

      <Part title="Two Roots Decide" intro="Drag an amber root. Bring the two together on the axis, then push them past the red line." demo={<SpringMassDemo />} minHeight={1150}>
        <Prose>
          A force changes the speed, and the speed changes the place. So laws of motion contain a second derivative. For a spring with a damper, try a solution of the form e<sup>st</sup>. The equation turns into a quadratic for s, and its two roots tell the whole story.
        </Prose>
        <Formula>x″ + 2a x′ + b x = 0 &nbsp; ⟹ &nbsp; s² + 2a s + b = 0, &nbsp; s = −a ± √(a² − b)</Formula>
        <Fact name="Three kinds of return">
          Let a and b be real. If a² &lt; b, every solution is e<sup>−at</sup> times a sine wave of angular frequency √(b − a²). If a² &gt; b, it is a sum of two exponentials. If a² = b, it is e<sup>−at</sup> times (c<sub>1</sub> + c<sub>2</sub>t). All solutions die out exactly if both roots have negative real part, which means a &gt; 0 and b &gt; 0.
        </Fact>
        <Prose>
          A quadratic has roots for every a and b only if complex numbers are allowed. Here they earn their keep: the real part is the fading, the imaginary part is the swinging. Economists found the same roots in models of the business cycle, in <ModuleLink href="/cycles-and-chaos/multiplier-accelerator">The Multiplier and the Accelerator</ModuleLink>.
        </Prose>
      </Part>

      <Part title="Draw a Road and Drive" intro="Draw bumps, choose a speed, and look for the damper that suits both your back and your tyres." demo={<DrawnRoadDemo />} minHeight={1450}>
        <Prose>
          In a car the road pushes. The wheel follows it almost exactly, and the body follows the wheel through a spring and a damper. This makes two equations of second order that act on each other. Without the damper every bump would set off a swing that lasts for blocks. With too strong a damper you would feel each pebble.
        </Prose>
        <Fact kind="Rule" name="What a spring lets through">
          Let a body on a spring and a damper follow a base that moves as a sine wave, and let ω<sub>0</sub> = √(k/m). Once the start has faded, slow movements with ω much smaller than ω<sub>0</sub> are followed almost fully. For ω &gt; √2 ω<sub>0</sub> the body moves less than the base, whatever the damper. For every ω between 0 and √2 ω<sub>0</sub> it moves more, and most of all near ω<sub>0</sub> if the damper is weak.
        </Fact>
        <Prose>
          The same calculation protects cameras, laboratory tables and whole buildings. What happens when the pushes come at just the wrong pace is shown in <Link href="/diff-equations/pushing-back" className={LINK}>Resonance</Link>.
        </Prose>
      </Part>

      <Part title="Two Solutions Know All the Others" intro="Choose any start for the spring. Then switch to the pendulum and try the same recipe." demo={<TwoSolutionsDemo />} minHeight={1000}>
        <Prose>
          A solution of second order needs two numbers to begin with, a place and a speed. For a linear law you may add solutions and stretch them, and you get solutions again. So two are enough, if neither is a multiple of the other.
        </Prose>
        <Fact name="Superposition">
          Let p and q be continuous on an interval. The solutions of x″ + p(t) x′ + q(t) x = 0 form a vector space of dimension two. Two solutions u and v span it exactly if uv′ − u′v is not zero at some point of the interval, and then it is zero nowhere.
        </Fact>
        <Drawer title="The number uv′ − u′v">
          <p>It is called the Wronskian, W. From the equation follows W′ = −p(t)W, a law of first order for a single number. Its solution is an exponential times the starting value, so W is either always zero or never zero. For a spring without friction p = 0, and W does not change at all.</p>
          <p>If a push is added on the other side of the equation, one solution of the full equation plus all mixtures of u and v gives every solution. Exactly one of them fits a given start.</p>
        </Drawer>
      </Part>

      <Closing points={[
        'Trying e to the power st turns a differential equation into a quadratic.',
        'Real parts of the roots are fading or growing, imaginary parts are swinging.',
        'For a linear law of second order, two solutions give all of them. For a pendulum they do not.',
      ]}>
        <ModuleLink href="/waves-and-optics/damping-and-resonance">Damping and Resonance</ModuleLink> for the physics of swings, <ModuleLink href="/classical-mechanics/oscillations">Oscillations</ModuleLink> for coupled ones, <ModuleLink href="/skolem-problem">The Skolem Problem</ModuleLink> for laws of this kind that move in steps, and <Link href="/diff-equations/power-series-solutions" className={LINK}>Power-Series Solutions</Link> for p and q that change with time.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
