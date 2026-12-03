'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';

const BraneStackScene = dynamic(
  () => import('@/components/StringTheory/Branes/BraneStackScene').then(m => m.BraneStackScene),
  { ssr: false }
);
const BoundaryConditionLab = dynamic(
  () => import('@/components/StringTheory/Branes/BoundaryConditionLab').then(m => m.BoundaryConditionLab),
  { ssr: false }
);
const GaugeMatrixDemo = dynamic(
  () => import('@/components/StringTheory/Branes/GaugeMatrixDemo').then(m => m.GaugeMatrixDemo),
  { ssr: false }
);
const BraneworldDemo = dynamic(
  () => import('@/components/StringTheory/Branes/BraneworldDemo').then(m => m.BraneworldDemo),
  { ssr: false }
);
const BraneCollisionDemo = dynamic(
  () => import('@/components/StringTheory/Branes/BraneCollisionDemo').then(m => m.BraneCollisionDemo),
  { ssr: false }
);

export default function BranesPage() {
  return (
    <StringTheoryPageLayout slug="branes">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Where Open Strings End
        </h2>
        <p className="text-foreground/80">
          Open strings have to end somewhere. They end on D-branes, surfaces
          that turned out to be real objects with physics of their own.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Brane Stack
        </h2>
        <p className="text-foreground/80 mb-4">
          Add branes with the slider and orbit the camera. Open-string ends stay
          glued to the planes, while purple closed loops drift anywhere.
        </p>
        <BraneStackScene />
        <DeepDive title="The Brane Stack" accentColor="indigo">
          <p>
            An open string has two endpoints — and the mathematics of string theory
            demands boundary conditions telling those endpoints what they may do.
            The surprise, made precise by <strong>Joseph Polchinski in 1995</strong>,
            is that one of the two options pins the endpoints to a hypersurface in
            spacetime. These surfaces — <strong>D-branes</strong> — turned out to be
            dynamical objects in their own right, with tension, charge, and their
            own physics living on them. They transformed string theory almost
            overnight, and they are the bridge from strings to gauge theory,
            braneworlds, and holography.
          </p>

          <p>
            Here is the picture to hold in your mind. Glowing planes are
            <strong> D-branes</strong> floating in the higher-dimensional
            <strong> bulk</strong>. Every open string must end on a brane: its two
            endpoints slide freely <em>along</em> the surfaces but can never leave
            them. Some strings begin and end on the same brane; others stretch
            across the gap between two different branes. Meanwhile closed-string
            loops — which have no endpoints at all — drift unconstrained through
            the bulk.
          </p>
          <p>
            <strong>Try it:</strong> Add branes with the slider and watch cyan
            strings appear, stretched between different branes. Crank the spawn
            rate to fill the scene, then orbit the camera and notice how every
            open-string endpoint stays glued to a plane while the purple closed
            loops wander anywhere they like.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dirichlet vs. Neumann
        </h2>
        <p className="text-foreground/80 mb-4">
          Set an endpoint to Dirichlet, then pin one axis at a time and watch
          the brane shrink: plane (D2), line (D1), point (D0).
        </p>
        <BoundaryConditionLab />
        <DeepDive title="Dirichlet vs. Neumann" accentColor="indigo">
          <p>
            Each coordinate of a string endpoint independently obeys one of two
            boundary conditions. A <strong>Neumann</strong> condition leaves that
            coordinate free — the endpoint slides without resistance. A
            <strong> Dirichlet</strong> condition freezes it to a fixed value. Pin
            one coordinate and the endpoint is confined to a plane; pin more and
            the surface shrinks. A <strong>Dp-brane</strong> is simply the surface
            with <em>p</em> free spatial directions — the &quot;D&quot; is for
            Dirichlet.
          </p>
          <p>
            <strong>Try it:</strong> Set an endpoint to Dirichlet, then pin
            coordinates one axis at a time and watch the badge count down: plane
            (D2), line (D1), point (D0). The pinned endpoint stays locked to the
            glowing surface no matter how wildly the rest of the string vibrates.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Stacks of Branes and U(N) Gauge Symmetry
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise N to grow the gauge group from U(1) to U(4). Then drag the
          separation slider: stretched strings turn amber as they gain mass.
        </p>
        <GaugeMatrixDemo />
        <DeepDive title="Stacks of Branes and U(N) Gauge Symmetry" accentColor="indigo">
          <p>
            The massless vibration of an open string living on a single brane is a
            photon-like particle: a <strong>U(1) gauge field</strong> confined to
            the brane. Stack N branes on top of each other and a string can start
            on brane <em>i</em> and end on brane <em>j</em> — N² distinct sectors
            that assemble into an N×N matrix of gauge fields, the hallmark of
            <strong> U(N) gauge symmetry</strong>. Geometry has become gauge
            theory: the same structure that underlies the strong and electroweak
            forces appears automatically from coincident branes.
          </p>
          <p>
            <strong>Try it:</strong> Raise N and watch the sector grid grow from
            U(1) to U(4). Then drag the separation slider: the stack splits, the
            off-diagonal strings visibly stretch and turn amber as they gain
            mass, and U(N) breaks to U(1)&nbsp;×&nbsp;…&nbsp;×&nbsp;U(1) — a
            geometric picture of the Higgs mechanism giving mass to W bosons.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Braneworld: Why Gravity Is Weak
        </h2>
        <p className="text-foreground/80 mb-4">
          Toggle graviton view and follow the closed loops as they escape the
          brane into the bulk.
        </p>
        <BraneworldDemo />
        <DeepDive title="The Braneworld: Why Gravity Is Weak" accentColor="indigo">
          <p>
            If gauge fields live on branes, a bold idea follows: perhaps our
            entire universe is a <strong>3-brane</strong> embedded in a
            higher-dimensional bulk. Electrons, quarks, and photons are open
            strings — permanently stuck to the brane, which is why we never see
            the extra dimensions. But the <strong>graviton</strong> is a closed
            string, with no endpoints to pin down. Gravity alone leaks off into
            the bulk, diluting its strength — one candidate explanation for why
            gravity is so absurdly feeble compared with the other forces.
          </p>
          <p>
            <strong>Try it:</strong> Toggle graviton view to dim the brane and
            follow the closed loops as they escape. The fading wireframe shells
            show gravity&apos;s influence spreading through the bulk — spread
            over more dimensions, it weakens faster.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Colliding Branes and the Big Bang
        </h2>
        <p className="text-foreground/80 mb-4">
          Scrub the slider from approach through collision to expansion and
          watch two branes meet in a big bang.
        </p>
        <BraneCollisionDemo />
        <DeepDive title="Colliding Branes and the Big Bang" accentColor="indigo">
          <p>
            Because branes are dynamical — they carry <strong>tension</strong> and
            <strong> charge</strong>, they bend, move, and attract one another —
            they can collide. In the <strong>ekpyrotic scenario</strong>, our big
            bang was the moment two parallel branes smashed together, converting
            the energy of the collision into the hot, dense plasma of the early
            universe. It is speculative cosmology, but it shows how thoroughly
            branes changed the questions string theory could ask.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>D-branes are surfaces where open-string ends are pinned by Dirichlet conditions.</li>
          <li>N stacked branes carry a U(N) gauge theory; pulling them apart is a Higgs mechanism.</li>
          <li>If our universe is a brane, only gravity leaks into the bulk, which may be why it is weak.</li>
          <li>Branes move and can collide, perhaps setting off a big bang.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
