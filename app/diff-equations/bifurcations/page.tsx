'use client';

import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SaddleNodeBifurcationDemo } from '@/components/DiffEquations/Bifurcations/SaddleNodeBifurcationDemo';
import { PitchforkBifurcationDemo } from '@/components/DiffEquations/Bifurcations/PitchforkBifurcationDemo';
import { HopfBifurcationDemo } from '@/components/DiffEquations/Bifurcations/HopfBifurcationDemo';

export default function BifurcationsPage() {
  return (
    <DiffEquationsPageLayout slug="bifurcations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Are Bifurcations?
        </h2>
        <p className="text-foreground/80">
          Turn one dial a little past a critical value and a system can reorganize itself:
          equilibria appear, vanish, split, or start to oscillate.
        </p>
      </section>

      {/* Demo 1: Saddle-Node */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Saddle-Node Bifurcation
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide r from negative toward zero and watch the two equilibria of dx/dt = r + x&sup2;
          move together, collide at r = 0, and disappear.
        </p>
        <SaddleNodeBifurcationDemo />
        <DeepDive title="What Are Bifurcations?" accentColor="cyan">
          <p>
            A <strong>bifurcation</strong> occurs when a small change in a parameter causes a
            qualitative change in the behavior of a dynamical system. As a parameter crosses a
            critical value, equilibria can appear, disappear, or change stability -- the
            topological structure of the phase portrait is fundamentally altered.
          </p>
          <p>
            Bifurcation theory is central to understanding how systems transition between
            different regimes of behavior. It explains phenomena ranging from the buckling of
            beams and the onset of turbulence to population collapses in ecology and the
            emergence of oscillations in chemical reactions.
          </p>
          <p>
            <strong>Structural stability:</strong> A system is structurally stable if small
            perturbations to the equations do not change the qualitative behavior.
            Bifurcations are precisely the points where structural stability fails -- where
            the system&apos;s character is on a knife&apos;s edge between two qualitatively
            different behaviors.
          </p>
        </DeepDive>
        <DeepDive title="Saddle-Node Bifurcation" accentColor="cyan">
          <p>
            The saddle-node bifurcation is the most fundamental: two equilibria (one stable,
            one unstable) collide and annihilate each other as a parameter varies. The normal
            form is dx/dt = r + x&sup2;. For r &lt; 0 two fixed points exist; at r = 0 they
            merge; for r &gt; 0 no equilibria remain.
          </p>
          <p>
            <strong>Key insight:</strong> The saddle-node bifurcation is the generic mechanism
            by which fixed points are created or destroyed. It appears in models of
            population dynamics (critical harvesting threshold), laser physics (lasing
            threshold), and neuroscience (excitability of neurons).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Pitchfork */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Pitchfork Bifurcation
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide r through zero: in the supercritical case one equilibrium splits smoothly into
          two. Then switch to subcritical and see the system jump instead.
        </p>
        <PitchforkBifurcationDemo />
        <DeepDive title="Pitchfork Bifurcation" accentColor="cyan">
          <p>
            Pitchfork bifurcations arise in systems with symmetry. In the
            <strong> supercritical</strong> case (dx/dt = rx - x&sup3;), a stable equilibrium
            at the origin loses stability and spawns two new stable branches -- a &quot;symmetry
            breaking&quot; event. In the <strong>subcritical</strong> case (dx/dt = rx + x&sup3;),
            unstable branches exist before the bifurcation and collide with the origin,
            causing a sudden jump.
          </p>
          <p>
            <strong>Key insight:</strong> Supercritical pitchfork bifurcations produce a
            smooth, continuous transition -- the new equilibria grow gradually from zero
            amplitude. Subcritical pitchfork bifurcations are more dangerous: they can
            cause a system to jump suddenly to a distant state with no warning, a phenomenon
            related to hysteresis and catastrophic transitions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Hopf */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Hopf Bifurcation
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise {'\u03BC'} past zero and watch the spiral sink give way to a limit cycle that
          grows as {'\u03BC'} increases. Reset the trajectories to see them settle again.
        </p>
        <HopfBifurcationDemo />
        <DeepDive title="Hopf Bifurcation" accentColor="cyan">
          <p>
            The Hopf bifurcation is the birth of oscillations. In a 2D system, a stable
            equilibrium (spiral sink) loses stability and gives rise to a <strong>limit
            cycle</strong> -- a periodic orbit. The normal form in polar coordinates is
            dr/dt = {'\u03BC'}r - r&sup3;, d{'\u03B8'}/dt = {'\u03C9'}. For {'\u03BC'} &lt; 0
            the origin is a stable spiral; for {'\u03BC'} &gt; 0 the origin is unstable and a
            stable limit cycle of radius {'\u221A\u03BC'} appears.
          </p>
          <p>
            <strong>Key insight:</strong> The Hopf bifurcation explains the onset of
            self-sustained oscillations in countless physical systems: the flutter of
            aircraft wings, the beating of the heart, oscillating chemical reactions
            (Belousov-Zhabotinsky), and the transition from laminar to oscillatory fluid flow.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-sky-50 to-cyan-50 dark:from-sky-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Saddle-node: two equilibria collide and vanish.</li>
          <li>Pitchfork: symmetry breaks and one equilibrium splits into three, or the system jumps.</li>
          <li>Hopf: a fixed point loses stability and a limit cycle is born.</li>
          <li>A bifurcation diagram shows how a system&apos;s structure depends on one parameter.</li>
        </ul>
      </section>
    </DiffEquationsPageLayout>
  );
}
