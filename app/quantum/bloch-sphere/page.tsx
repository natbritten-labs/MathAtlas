'use client';

import dynamic from 'next/dynamic';
import { QuantumPageLayout } from '@/components/Quantum/QuantumPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
const InteractiveBlochSphere = dynamic(() => import('@/components/Quantum/BlochSphere/InteractiveBlochSphere').then(m => m.InteractiveBlochSphere), { ssr: false });
const GateRotations = dynamic(() => import('@/components/Quantum/BlochSphere/GateRotations').then(m => m.GateRotations), { ssr: false });
const TrajectoryTrails = dynamic(() => import('@/components/Quantum/BlochSphere/TrajectoryTrails').then(m => m.TrajectoryTrails), { ssr: false });
const BlochSphereStates = dynamic(() => import('@/components/Quantum/BlochSphere/BlochSphereStates').then(m => m.BlochSphereStates), { ssr: false });

export default function BlochSpherePage() {
  return (
    <QuantumPageLayout slug="bloch-sphere">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Every Qubit Lives on a Sphere
        </h2>
        <p className="text-foreground/80">
          Every state of a single qubit is a point on a sphere, and every gate is a
          <strong> rotation</strong> of it. Spin it, push the state around, and watch.
        </p>
      </section>

      {/* Demo 1: Interactive Bloch Sphere */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Bloch Sphere
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag to orbit the sphere and use the sliders to move the glowing state. |0⟩ is the
          north pole, |1⟩ the south pole, and the equator is a 50/50 split.
        </p>
        <InteractiveBlochSphere />
        <DeepDive title="The Bloch Sphere" accentColor="cyan">
          <p>
            The <strong>Bloch sphere</strong> is a beautiful geometric representation of
            a single qubit. Every pure state |ψ⟩ = cos(θ/2)|0⟩ + e<sup>iφ</sup>sin(θ/2)|1⟩
            maps to a unique point on the surface of a unit sphere, where θ is the polar
            angle and φ is the azimuthal angle.
          </p>
          <p>
            |0⟩ sits at the north pole, |1⟩ at the south pole, and every other state
            lives somewhere on the surface. Quantum gates are simply <strong>rotations</strong> of
            this sphere.
          </p>
          <p>
            Drag to orbit the sphere. Use the sliders to move the state vector (the
            glowing point) anywhere on the surface. Watch how the state equation,
            probabilities, and Bloch coordinates update in real time.
          </p>
          <p>
            <strong>North Pole:</strong> θ = 0 → |0⟩ with 100% probability of measuring 0
          </p>
          <p>
            <strong>South Pole:</strong> θ = π → |1⟩ with 100% probability of measuring 1
          </p>
          <p>
            <strong>Equator:</strong> θ = π/2 → Equal superposition, 50/50 outcomes. Phase φ varies around the equator
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Gate Rotations */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gates as Rotations
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a gate and click &quot;Apply Gate&quot; to watch the state rotate. X flips |0⟩ to |1⟩;
          H turns |0⟩ into |+⟩ on the equator.
        </p>
        <GateRotations />
        <DeepDive title="Gates as Rotations" accentColor="cyan">
          <p>
            Every single-qubit gate corresponds to a rotation of the Bloch sphere.
            The <strong>X gate</strong> (NOT) is a 180° rotation around the X-axis — it
            flips |0⟩ to |1⟩. The <strong>Hadamard</strong> gate rotates 180° around an
            axis between X and Z, mapping |0⟩ to |+⟩. Click gates to see the state vector
            rotate in real time.
          </p>
          <p>
            <strong>Gate Quick Reference</strong>
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-muted-foreground">
            <div><span className="font-mono font-bold text-red-400">X</span> — 180° around X (bit flip)</div>
            <div><span className="font-mono font-bold text-green-400">Y</span> — 180° around Y</div>
            <div><span className="font-mono font-bold text-blue-400">Z</span> — 180° around Z (phase flip)</div>
            <div><span className="font-mono font-bold text-yellow-400">H</span> — 180° around (X+Z)/√2</div>
            <div><span className="font-mono font-bold text-purple-400">S</span> — 90° around Z (√Z)</div>
            <div><span className="font-mono font-bold text-pink-400">T</span> — 45° around Z (⁴√Z)</div>
          </div>
        </DeepDive>
      </section>

      {/* Demo 3: Trajectory Trails */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Trajectory Trails
        </h2>
        <p className="text-foreground/80 mb-4">
          Apply gates and each rotation leaves a colored arc. Try the HZH = X preset: three
          arcs land exactly where a single X gate would.
        </p>
        <TrajectoryTrails />
        <DeepDive title="Trajectory Trails" accentColor="cyan">
          <p>
            Apply sequences of gates and watch the state trace colored arcs on the Bloch
            sphere. Each gate&apos;s rotation leaves a visible trail, building up a
            geometric record of the computation. Try the preset sequences to see
            famous gate identities visualized as paths that return to the same point.
          </p>
          <p>
            <strong>Try this:</strong> Apply H → Z → H and watch it trace three arcs
            that end up at the same place as a single X gate. This is the
            identity HZH = X, visualized geometrically. The Hadamard gate
            &quot;conjugates&quot; Z into X by changing the rotation axis.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Named States */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Six Cardinal States
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each of the six states to highlight it on the sphere. They sit in pairs at
          the ends of the X, Y and Z axes.
        </p>
        <BlochSphereStates />
        <DeepDive title="The Six Cardinal States" accentColor="cyan">
          <p>
            Six special states sit at the endpoints of the three axes. They form three
            mutually unbiased bases — measuring a state from one basis gives completely
            random results in the other two bases. Click each state to highlight it
            on the sphere.
          </p>
          <p>
            <strong>Three bases</strong> — Z (computational), X (Hadamard), and Y (circular)
            bases correspond to the three sphere axes
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-cyan-50 to-indigo-50 dark:from-cyan-900/20 dark:to-indigo-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every single-qubit pure state is a point on a sphere, set by θ and φ.</li>
          <li>Single-qubit gates are rotations of the sphere about fixed axes.</li>
          <li>Gate identities are different paths that end at the same point.</li>
          <li>The X, Y and Z axes give three bases that are random relative to each other.</li>
        </ul>
      </section>
    </QuantumPageLayout>
  );
}
