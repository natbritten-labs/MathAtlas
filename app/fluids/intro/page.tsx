'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ContinuumExplorer } from '@/components/Fluids/Intro/ContinuumExplorer';
import { ViscosityComparison } from '@/components/Fluids/Intro/ViscosityComparison';
import { CompressibilityDemo } from '@/components/Fluids/Intro/CompressibilityDemo';

export default function IntroPage() {
  return (
    <FluidsPageLayout slug="intro">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Is a Fluid?
        </h2>
        <p className="text-foreground/80">
          Water, air, honey: anything that flows instead of holding its shape. Three ideas
          get fluid dynamics started &mdash; the continuum, viscosity, and compressibility.
        </p>
      </section>

      {/* Continuum Hypothesis */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Continuum Hypothesis
        </h2>
        <p className="text-foreground/80 mb-4">
          Slide from the molecular view to the continuum view and watch the random jitter of
          individual molecules blur into smooth flow arrows.
        </p>
        <ContinuumExplorer />
        <DeepDive title="The Continuum Hypothesis" accentColor="blue">
          <p>
            A fluid is any substance that deforms continuously under an applied shear
            stress &mdash; liquids and gases alike. Unlike solids, fluids have no preferred
            shape and will flow to fill their container. Fluid dynamics studies how these
            substances move, and it all begins with three foundational ideas: the continuum
            hypothesis, viscosity, and compressibility.
          </p>
          <p>
            At the molecular level, a fluid is a chaotic swarm of individual molecules
            bouncing around. But if we zoom out far enough, the random molecular motion
            averages into smooth, deterministic fields &mdash; velocity, pressure, density
            &mdash; that vary continuously in space and time. This is the{' '}
            <strong>continuum hypothesis</strong>, and it is the foundation on which the
            Navier-Stokes equations are built.
          </p>
          <p>
            <strong>Continuum hypothesis</strong> &mdash; We treat the fluid as a
            continuous medium rather than tracking individual molecules. This is valid
            when the mean free path is much smaller than the length scales of interest
            (Knudsen number Kn &laquo; 1).
          </p>
        </DeepDive>
      </section>

      {/* Viscosity */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Viscosity &mdash; A Fluid&apos;s Resistance to Shear
        </h2>
        <p className="text-foreground/80 mb-4">
          The top plate drags the fluid beneath it. Change the plate speed and boundary layer
          thickness, and watch the velocity profile go from nearly uniform (water-like) to a
          straight line (honey-like).
        </p>
        <ViscosityComparison />
        <DeepDive title="Viscosity and Couette Flow" accentColor="blue">
          <p>
            Viscosity measures how strongly a fluid resists being deformed. Water has low
            viscosity &mdash; layers of fluid slide past each other easily. Honey has high
            viscosity &mdash; internal friction couples adjacent layers tightly together.
            The simplest setup to see this difference is <strong>Couette flow</strong>:
            fluid between two parallel plates, one moving and one stationary.
          </p>
          <p>
            In a low-viscosity fluid, the velocity is nearly uniform across the gap except
            in thin boundary layers near the walls. In a high-viscosity fluid, the velocity
            varies linearly from zero at the stationary wall to the plate speed at the
            moving wall.
          </p>
          <p>
            <strong>Viscosity (&mu;)</strong> &mdash; The proportionality constant between
            shear stress and strain rate. High viscosity means strong internal friction;
            low viscosity means layers slide freely. The ratio &nu; = &mu;/&rho; is the
            kinematic viscosity.
          </p>
          <p>
            <strong>Couette flow</strong> &mdash; The canonical setup of flow between
            parallel plates. It is one of the few exact solutions to the Navier-Stokes
            equations and provides direct insight into how viscosity shapes the velocity
            profile.
          </p>
        </DeepDive>
      </section>

      {/* Compressibility */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Compressibility &mdash; Can the Fluid Be Squeezed?
        </h2>
        <p className="text-foreground/80 mb-4">
          Push the piston in each mode. Compressible: a pressure wave travels down the tube.
          Incompressible: every particle shifts at the same moment.
        </p>
        <CompressibilityDemo />
        <DeepDive title="Compressible and Incompressible Flow" accentColor="blue">
          <p>
            When you push a piston into a tube of gas, the molecules near the piston crowd
            together first, and this compression propagates outward as a <strong>pressure
            wave</strong> traveling at the speed of sound. This is{' '}
            <strong>compressible flow</strong>.
          </p>
          <p>
            For liquids (and gases at low Mach numbers), density changes are negligible.
            In the <strong>incompressible</strong> idealization, pressure disturbances
            propagate instantaneously &mdash; every particle in the tube shifts at the same
            moment.
          </p>
          <p>
            <strong>Compressibility</strong> &mdash; In compressible flow, density varies
            significantly and pressure disturbances travel at a finite wave speed. In
            incompressible flow (Mach number M &laquo; 1), density is approximately
            constant and the governing equations simplify considerably.
          </p>
        </DeepDive>
      </section>

      {/* Key Concepts Summary */}
      <section className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Concepts
        </h2>
        <ul className="text-sm text-foreground/80 space-y-2">
          <li>Up close a fluid is molecules; zoomed out, it is smooth fields (Kn &laquo; 1).</li>
          <li>Viscosity (&mu;) is internal friction: it sets how fast layers slide past each other.</li>
          <li>Compressible flow sends pressure waves; incompressible flow responds everywhere at once.</li>
          <li>Couette flow, between a moving and a still plate, is an exact Navier-Stokes solution.</li>
        </ul>
      </section>
    </FluidsPageLayout>
  );
}
