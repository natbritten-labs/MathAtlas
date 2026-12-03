'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SpringMassDemo } from '@/components/DiffEquations/SecondOrder/SpringMassDemo';
import { ResonanceDemo } from '@/components/DiffEquations/SecondOrder/ResonanceDemo';
import { DampingComparisonDemo } from '@/components/DiffEquations/SecondOrder/DampingComparisonDemo';

export default function SecondOrderPage() {
  return (
    <DiffEquationsPageLayout slug="second-order">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Harmonic Oscillator
        </h2>
        <p className="text-foreground/80">
          One equation, mx&quot; + bx&apos; + kx = 0, describes a bouncing spring, a car
          suspension, and an electrical circuit. Change three numbers and watch it oscillate,
          settle, or ring.
        </p>
      </section>

      {/* Demo 1: Spring-Mass System */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Spring-Mass System
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the mass, spring constant, and damping, and watch the mass bounce while x(t) is
          plotted beside it. Add damping and see the oscillations shrink, then stop oscillating
          altogether.
        </p>
        <SpringMassDemo />
        <DeepDive title="Spring-Mass System" accentColor="cyan">
          <p>
            The second-order linear ODE is one of the most important equations in all of
            physics and engineering. The general form for a damped, unforced oscillator is:
          </p>
          <div className="bg-secondary rounded-lg px-5 py-3 font-mono text-sky-600 dark:text-sky-400 text-center text-lg">
            mx&quot; + bx&apos; + kx = 0
          </div>
          <p>
            Here <strong>m</strong> is the mass, <strong>b</strong> is the damping coefficient,
            and <strong>k</strong> is the spring constant. This equation models everything from
            car suspensions to electrical circuits (RLC), to the vibration of buildings during
            earthquakes.
          </p>
          <p>
            Watch a spring-mass system oscillate in real time. The left side shows the
            physical system, while the right side plots the displacement x(t) as it evolves.
            Adjust the mass, spring constant, and damping to see how the behavior changes
            between underdamped (oscillating), critically damped, and overdamped regimes.
          </p>
          <p>
            <strong>Key insight:</strong> The character of the solution depends entirely on the
            discriminant b&sup2; - 4mk. When negative, the system oscillates (underdamped). When
            zero, it returns to equilibrium as fast as possible without oscillating (critically
            damped). When positive, it decays exponentially without oscillation (overdamped).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Damping Comparison */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Damping Regime Comparison
        </h2>
        <p className="text-foreground/80 mb-4">
          Underdamped, critically damped, and overdamped curves are drawn side by side. Move the
          slider to place your own curve at any damping ratio and compare it with the three
          reference cases.
        </p>
        <DampingComparisonDemo />
        <DeepDive title="The Characteristic Equation" accentColor="cyan">
          <p>
            To solve a second-order linear ODE with constant coefficients, we substitute the
            trial solution x = e<sup>rt</sup> and obtain the <strong>characteristic equation</strong>:
          </p>
          <div className="bg-secondary rounded-lg px-5 py-3 font-mono text-sky-600 dark:text-sky-400 text-center text-lg">
            mr&sup2; + br + k = 0
          </div>
          <p>
            The roots of this quadratic determine the behavior of the solution:
          </p>
          <ul className="space-y-2 ml-4">
            <li>
              <strong className="text-green-500">Two complex roots</strong> (b&sup2; &lt; 4mk) &mdash;
              underdamped oscillation with exponential decay envelope
            </li>
            <li>
              <strong className="text-orange-500">Repeated real root</strong> (b&sup2; = 4mk) &mdash;
              critically damped, fastest non-oscillatory return to equilibrium
            </li>
            <li>
              <strong className="text-red-500">Two distinct real roots</strong> (b&sup2; &gt; 4mk) &mdash;
              overdamped, slow exponential decay without oscillation
            </li>
          </ul>
        </DeepDive>
        <DeepDive title="Damping Regime Comparison" accentColor="cyan">
          <p>
            Compare all three damping regimes side by side. The dashed lines show the
            exponential envelope that bounds the underdamped oscillation. Use the slider to
            place your own curve at any damping ratio and see how it compares to the reference
            cases.
          </p>
          <p>
            <strong>Key insight:</strong> Critical damping (&zeta; = 1) is the boundary between
            oscillation and pure decay. It represents the fastest return to equilibrium without
            overshooting -- which is why it is used in door closers, car shock absorbers, and
            analog meter movements.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Resonance */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Resonance Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep the driving frequency &omega; past the natural frequency and watch the amplitude
          spike. Lower the damping to make the peak taller and sharper.
        </p>
        <ResonanceDemo />
        <DeepDive title="Forced Oscillations and Resonance" accentColor="cyan">
          <p>
            When we apply an external periodic force F&#8320;cos(&omega;t) to the oscillator,
            the equation becomes:
          </p>
          <div className="bg-secondary rounded-lg px-5 py-3 font-mono text-sky-600 dark:text-sky-400 text-center text-lg">
            x&quot; + 2&zeta;&omega;&#8320;x&apos; + &omega;&#8320;&sup2;x = F&#8320;cos(&omega;t)
          </div>
          <p>
            The steady-state response has an amplitude that depends on the driving
            frequency &omega;. When &omega; approaches the natural frequency &omega;&#8320; and
            damping is small, the amplitude grows dramatically -- this is <strong>resonance</strong>.
            Resonance explains why soldiers break step on bridges, how radio tuners work, and
            why opera singers can shatter glass.
          </p>
        </DeepDive>
        <DeepDive title="Resonance Explorer" accentColor="cyan">
          <p>
            The top plot shows the frequency response curve: the steady-state amplitude as a
            function of driving frequency. The bottom plot shows the actual displacement over
            time. Sweep the driving frequency &omega; through the natural frequency to see the
            dramatic amplitude growth at resonance.
          </p>
          <p>
            <strong>Key insight:</strong> The resonance peak becomes sharper and taller as
            damping decreases. With zero damping, the amplitude at resonance would be infinite
            -- in practice, nonlinear effects or material failure intervene first. The quality
            factor Q = 1/(2&zeta;) measures how sharp the resonance peak is.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Substituting x = e<sup>rt</sup> turns the ODE into a quadratic whose roots set the behavior.</li>
          <li>The sign of b&sup2; - 4mk decides underdamped, critically damped, or overdamped.</li>
          <li>Critical damping (&zeta; = 1) is the fastest return to rest without overshoot.</li>
          <li>Driving near the natural frequency makes the amplitude peak; damping limits the peak.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
