'use client';

import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { StressEnergyVisualizer } from '@/components/Relativity/EinsteinEquations/StressEnergyVisualizer';
import { GPSRelativityCorrection } from '@/components/Relativity/EinsteinEquations/GPSRelativityCorrection';
import { GravTimeDilationMap } from '@/components/Relativity/EinsteinEquations/GravTimeDilationMap';
import { ShapiroTimeDelay } from '@/components/Relativity/EinsteinEquations/ShapiroTimeDelay';

export default function EinsteinEquationsPage() {
  return (
    <RelativityPageLayout slug="einstein-equations">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Most Beautiful Equation
        </h2>
        <p className="text-foreground/80">
          One equation ties the curvature of spacetime to the matter and energy inside it. Its
          effects are measurable everywhere, including in your phone&apos;s GPS.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Stress-Energy Tensor
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a source, such as dust, a perfect fluid, or an EM field, and click any cell of
          the 4&times;4 matrix to see what that component means physically.
        </p>
        <StressEnergyVisualizer />
        <DeepDive title="The Most Beautiful Equation" accentColor="amber">
          <p>
            Einstein&apos;s field equations G<sub>μν</sub> = 8πG T<sub>μν</sub>/c⁴ relate
            the curvature of spacetime (left side) to the distribution of matter and
            energy (right side). They are ten coupled, nonlinear partial differential
            equations — extraordinarily difficult to solve, yet elegant in their
            compression of all gravitational physics into a single tensor equation.
          </p>
          <p>
            This page explores the stress-energy tensor and the real-world
            applications that make GR not just beautiful but <strong>essential</strong> for
            modern technology and astronomy.
          </p>
        </DeepDive>
        <DeepDive title="The Stress-Energy Tensor" accentColor="amber">
          <p>
            The stress-energy tensor T<sub>μν</sub> is a 4&times;4 symmetric matrix that
            describes the density and flux of energy and momentum. Its components
            include energy density, momentum density, pressure, and shear stress.
            It is the &quot;source&quot; of gravity in Einstein&apos;s equations.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          GPS & Relativity
        </h2>
        <p className="text-foreground/80 mb-4">
          Turn the relativistic correction off and watch the position error grow by about 10 km
          a day. Satellite clocks gain a net 38 &mu;s/day that GPS has to correct for.
        </p>
        <GPSRelativityCorrection />
        <DeepDive title="GPS & Relativity" accentColor="amber">
          <p>
            GPS satellites orbit at 20,200 km altitude and 14,000 km/h. Special
            relativity says their clocks run <strong>slower</strong> (by 7 &mu;s/day)
            due to their speed. General relativity says they run <strong>faster</strong> (by
            45 &mu;s/day) due to weaker gravity. The net effect: satellite clocks gain
            38 &mu;s/day. Without correction, GPS would drift by ~10 km/day.
          </p>
          <p>
            <strong>Key insight:</strong> Your phone&apos;s GPS is a relativistic
            instrument. Every position fix relies on Einstein&apos;s equations
            being correct to parts per billion.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gravitational Time Dilation Map
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the altitude slider from sea level up past the GPS orbit and watch clocks higher
          up tick faster.
        </p>
        <GravTimeDilationMap />
        <DeepDive title="Gravitational Time Dilation Map" accentColor="amber">
          <p>
            Clocks at different altitudes tick at different rates. A clock at sea
            level ticks slower than one on a mountaintop. The effect is tiny —
            about 1 part in 10¹⁶ per meter of altitude — but modern atomic clocks
            can measure it across a height difference of just 1 cm.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Shapiro Time Delay
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the signal&apos;s closest approach to the Sun in and out. The closer the radar
          passes, the longer the delay.
        </p>
        <ShapiroTimeDelay />
        <DeepDive title="Shapiro Time Delay" accentColor="amber">
          <p>
            A radar signal sent past a massive object takes slightly longer than
            expected — not because the path is longer, but because <strong>time
            itself runs slower</strong> near the mass. Irwin Shapiro predicted
            this &quot;fourth test of GR&quot; in 1964, and it was confirmed by
            bouncing radar off Mercury and Venus as they passed behind the Sun.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Einstein&apos;s equations</strong> — G<sub>μν</sub> = 8πT<sub>μν</sub>{' '}
            links spacetime curvature to mass-energy distribution
          </li>
          <li>
            <strong>Stress-energy tensor</strong> — The source of gravity; encodes
            energy density, momentum flux, and pressure
          </li>
          <li>
            <strong>GPS depends on GR</strong> — Relativistic clock corrections are
            essential; without them, positions drift ~10 km/day
          </li>
          <li>
            <strong>Shapiro delay</strong> — Time slows near mass; confirmed
            by radar ranging in the solar system
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
