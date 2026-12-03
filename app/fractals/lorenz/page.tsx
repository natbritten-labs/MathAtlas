'use client';

import dynamic from 'next/dynamic';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const LorenzAttractor3D = dynamic(() => import('@/components/Fractals/Lorenz/LorenzAttractor3D').then(m => m.LorenzAttractor3D), { ssr: false });

export default function LorenzPage() {
  return (
    <FractalsPageLayout slug="lorenz">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Butterfly That Started Chaos Theory
        </h2>
        <p className="text-foreground/80">
          In 1963 Edward Lorenz rounded one number in a weather simulation and got completely
          different weather. The shape his equations trace is the butterfly below.
        </p>
      </section>

      {/* Main Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Lorenz Attractor
        </h2>
        <p className="text-foreground/80 mb-6">
          Watch the trajectory loop around one wing, then jump unpredictably to the other. Turn on
          &quot;Diverging Paths&quot; to see two particles starting 0.001 apart end up in
          completely different places.
        </p>
        <LorenzAttractor3D />
        <DeepDive title="The Butterfly That Started Chaos Theory" accentColor="teal">
          <p>
            In 1963, meteorologist Edward Lorenz made a startling discovery while
            running weather simulations. When he rounded a number from 0.506127 to
            0.506, the entire simulation diverged completely - proving that long-term
            weather prediction is fundamentally impossible.
          </p>
          <p>
            This &quot;sensitive dependence on initial conditions&quot; became known as the
            <strong> butterfly effect</strong>: the idea that a butterfly flapping its
            wings in Brazil could set off a tornado in Texas. The Lorenz attractor is
            the visual representation of this chaotic system.
          </p>
        </DeepDive>
        <DeepDive title="The Lorenz Equations" accentColor="teal">
          <p>
            The system is defined by three coupled differential equations:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm space-y-2">
            <div>dx/dt = σ(y - x)</div>
            <div>dy/dt = x(ρ - z) - y</div>
            <div>dz/dt = xy - βz</div>
          </div>
          <p>
            Where σ (sigma), ρ (rho), and β (beta) are parameters. The classic
            chaotic values are σ=10, ρ=28, β=8/3.
          </p>
        </DeepDive>
        <DeepDive title="What is a Strange Attractor?" accentColor="teal">
          <p>
            <strong>Attractor:</strong> A set that the system evolves toward. No matter where you
            start, you&apos;ll eventually end up near the attractor.
          </p>
          <p>
            <strong>Strange:</strong> The attractor has fractal structure - it&apos;s neither a
            point nor a smooth curve, but something in between with non-integer dimension.
          </p>
          <p>
            The Lorenz attractor has a fractal dimension of approximately 2.06.
            It&apos;s more than a surface but less than a volume - the trajectory
            fills space in a peculiar fractal way.
          </p>
        </DeepDive>
        <DeepDive title="The Two Wings" accentColor="teal">
          <p>
            The attractor has two &quot;wings&quot; - the system spirals around one wing
            for a while, then unpredictably switches to the other. The number of
            times it circles each wing before switching is chaotic and impossible
            to predict long-term.
          </p>
          <p>
            This is similar to weather: the system may be in one &quot;mode&quot; (sunny)
            for a while, then switch to another (rainy). When it switches and how
            long it stays is fundamentally unpredictable beyond a few days.
          </p>
        </DeepDive>
        <DeepDive title="Why Chaos Theory Matters" accentColor="teal">
          <p>
            Before Lorenz, scientists believed that more precise measurements and
            more powerful computers would eventually allow perfect prediction.
            Chaos theory revealed a fundamental limit: some systems are inherently
            unpredictable, not because we lack information, but because tiny errors
            grow exponentially.
          </p>
          <p>
            This has profound implications for weather forecasting, economics,
            ecology, and anywhere complex nonlinear systems appear. It&apos;s not that
            these systems are random - they follow precise rules - but they&apos;re
            deterministically unpredictable.
          </p>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
