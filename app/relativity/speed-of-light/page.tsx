'use client';

import dynamic from 'next/dynamic';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const LightClockDemo = dynamic(() => import('@/components/Relativity/SpeedOfLight/LightClockDemo').then(m => m.LightClockDemo), { ssr: false });
const VelocityAddition = dynamic(() => import('@/components/Relativity/SpeedOfLight/VelocityAddition').then(m => m.VelocityAddition), { ssr: false });
const SpacetimeIntervalCalc = dynamic(() => import('@/components/Relativity/SpeedOfLight/SpacetimeIntervalCalc').then(m => m.SpacetimeIntervalCalc), { ssr: false });
const MuonDecayDemo = dynamic(() => import('@/components/Relativity/SpeedOfLight/MuonDecayDemo').then(m => m.MuonDecayDemo), { ssr: false });

export default function SpeedOfLightPage() {
  return (
    <RelativityPageLayout slug="speed-of-light">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Cosmic Speed Limit
        </h2>
        <p className="text-foreground/80">
          Light moves at the same speed for every observer, however fast they are going. Hold
          that one fact fixed and clocks slow down, lengths shrink, and speeds stop adding up.
        </p>
      </section>

      {/* Demo 1: Light Clock */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Light Clock
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the velocity slider and watch the moving clock&apos;s photon take a longer
          diagonal path. Light can&apos;t go faster, so the moving clock ticks slower; at 86.6%
          of light speed it runs at half rate.
        </p>
        <LightClockDemo />
        <DeepDive title="The Cosmic Speed Limit" accentColor="amber">
          <p>
            In 1905, Einstein proposed something radical: the speed of light in vacuum,
            <em> c</em> = 299,792,458 m/s, is the same for all observers regardless of
            their motion. This single postulate, combined with the principle of relativity,
            overturns our everyday intuitions about space and time.
          </p>
          <p>
            Time slows down for moving objects. Lengths contract. And nothing with mass
            can ever reach the speed of light. These aren&apos;t just theoretical
            predictions — they&apos;re experimentally verified facts that GPS satellites
            must account for every day.
          </p>
        </DeepDive>
        <DeepDive title="The Light Clock" accentColor="amber">
          <p>
            Imagine a clock that ticks by bouncing a photon between two mirrors.
            When the clock is stationary, the photon travels straight up and down.
            But when the clock moves, the photon must travel a longer diagonal path —
            yet light speed is constant. The only resolution: <strong>time itself
            slows down</strong> for the moving clock.
          </p>
          <p>
            <strong>Try it:</strong> Drag the velocity slider and watch the photon&apos;s
            path stretch. The moving clock ticks slower by a factor of
            &gamma; = 1/&radic;(1 - v&sup2;/c&sup2;). At 86.6% of light speed,
            the clock runs at half the rate.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Velocity Addition */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Relativistic Velocity Addition
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the two velocity sliders and compare the Galilean sum with Einstein&apos;s. Push
          both close to c: the simple sum passes light speed, but the relativistic result never
          does.
        </p>
        <VelocityAddition />
        <DeepDive title="Relativistic Velocity Addition" accentColor="amber">
          <p>
            In everyday life, velocities simply add: if you walk at 5 km/h on a
            train moving at 100 km/h, you move at 105 km/h relative to the ground.
            But Einstein showed that the true formula is
            v = (v₁ + v₂) / (1 + v₁v₂/c²). No matter how you combine velocities,
            the result <strong>never exceeds c</strong>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Spacetime Interval */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Spacetime Interval
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the diagram to place two events and read off ds&sup2;. Try different placements
          to see the pair switch between timelike, spacelike, and lightlike.
        </p>
        <SpacetimeIntervalCalc />
        <DeepDive title="The Spacetime Interval" accentColor="amber">
          <p>
            While distances and time intervals change between reference frames,
            the <strong>spacetime interval</strong> ds² = -c²dt² + dx² + dy² + dz²
            is invariant — all observers agree on its value. It classifies pairs of
            events as timelike (causally connected), spacelike (causally disconnected),
            or lightlike (connected by light).
          </p>
          <p>
            <strong>Key insight:</strong> The spacetime interval replaces the
            Euclidean distance formula of everyday geometry. Its minus sign in
            front of the time term is what makes spacetime fundamentally different
            from ordinary 4D space.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Muon Decay */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cosmic Muons: Time Dilation in Nature
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Start in Classical mode and see how few muons reach the ground, then switch to
          Relativistic. Time dilation stretches their lifetime by about 22 times, so most
          survive the 15 km trip.
        </p>
        <MuonDecayDemo />
        <DeepDive title="Cosmic Muons: Time Dilation in Nature" accentColor="amber">
          <p>
            Muons are subatomic particles created when cosmic rays hit the upper
            atmosphere. They have a mean lifetime of just 2.2 &mu;s — at nearly the
            speed of light, they should only travel ~660 m before decaying.
            Yet we detect them at sea level, 15 km below their creation point.
            The explanation: time dilation stretches their lifetime by a factor
            of ~22.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Constant speed of light</strong> — c is the same in all
            inertial reference frames, regardless of the motion of source or observer
          </li>
          <li>
            <strong>Time dilation</strong> — Moving clocks tick slower by a
            factor of &gamma; = 1/&radic;(1 - v²/c²)
          </li>
          <li>
            <strong>Velocity addition</strong> — Speeds combine via
            (v₁ + v₂)/(1 + v₁v₂/c²), never exceeding c
          </li>
          <li>
            <strong>Spacetime interval</strong> — The invariant ds² classifies
            causal relationships between events
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
