'use client';

import { FluidsPageLayout } from '@/components/Fluids/FluidsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { VorticityIntro } from '@/components/Fluids/Vorticity/VorticityIntro';
import { CirculationCalculator } from '@/components/Fluids/Vorticity/CirculationCalculator';
import { VortexDynamics } from '@/components/Fluids/Vorticity/VortexDynamics';

export default function VorticityPage() {
  return (
    <FluidsPageLayout slug="vorticity">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          What Is Vorticity?
        </h2>
        <p className="text-foreground/80">
          Vorticity measures how fast each tiny bit of fluid spins about its own center.
          Surprisingly, fluid can swirl around in a circle without spinning at all.
        </p>
      </section>

      {/* Demo 1: Vorticity Intro */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Vorticity Field Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Move your cursor over the flow: the paddle wheel spins at the local vorticity. Try
          the <strong>Irrotational Vortex</strong> preset &mdash; the fluid swirls around the
          origin, but the paddle does <em>not</em> spin.
        </p>
        <VorticityIntro />
        <DeepDive title="What Is Vorticity?" accentColor="blue">
          <p>
            Vorticity is the fundamental measure of local rotation in a fluid. Mathematically,
            it is the curl of the velocity field. In two dimensions, the velocity
            field <strong>v</strong> = (u, v) has a single scalar vorticity component:
          </p>
          <div className="bg-muted/50 rounded-lg p-4 font-mono text-center text-foreground">
            <span className="text-lg">
              &omega; = &nabla; &times; <strong>v</strong> = &part;v/&part;x &minus; &part;u/&part;y
            </span>
          </div>
          <p>
            Positive vorticity means counterclockwise rotation; negative means clockwise.
            A key insight: fluid can travel in circles (like an irrotational vortex) without
            having any vorticity — the fluid elements translate around the origin but do not
            spin about their own centers. This distinction between <em>circulation of the flow</em> and
            <em>local rotation of fluid elements</em> is central to understanding vorticity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Circulation Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Circulation Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place three or more points forming a closed loop. Then drag the loop
          across the vortex center and watch the circulation &Gamma; jump.
        </p>
        <CirculationCalculator />
        <DeepDive title="Circulation" accentColor="blue">
          <p>
            Circulation is the line integral of velocity around a closed curve:
          </p>
          <div className="bg-muted/50 rounded-lg p-4 font-mono text-center text-foreground">
            <span className="text-lg">
              &Gamma; = ∮ <strong>v</strong> &middot; d<strong>l</strong>
            </span>
          </div>
          <p>
            By <strong>Stokes&apos; theorem</strong>, circulation equals the integral of vorticity
            over the area enclosed by the curve: &Gamma; = ∬ &omega; dA. This means
            circulation around a contour that encloses a vortex core is non-zero, while a contour
            that avoids all vorticity gives &Gamma; &asymp; 0.
          </p>
          <p>
            The calculator numerically
            evaluates &Gamma; by sampling the velocity at ~200 points along the contour.
          </p>
        </DeepDive>
        <DeepDive title="Kelvin's Circulation Theorem" accentColor="blue">
          <p>
            One of the most powerful results in fluid dynamics:
            for an inviscid, barotropic fluid under conservative body forces, the circulation
            around any material loop (a loop that moves with the fluid) is constant in time:
          </p>
          <div className="bg-muted/50 rounded-lg p-4 font-mono text-center text-foreground">
            <span className="text-lg">
              D&Gamma;/Dt = 0
            </span>
          </div>
          <p>
            This explains why vortices are so persistent in nature — once created, they
            cannot be destroyed in an ideal fluid. Viscosity is required to diffuse and
            ultimately dissipate vorticity. It also implies that in an initially irrotational
            flow, no vorticity can be generated internally (it must come from boundaries
            or non-conservative forces).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Vortex Dynamics */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Vortex Interaction Simulator
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a preset: a like-signed pair orbits, a dipole travels in a straight line, and
          two pairs leapfrog. Choose <strong>Custom</strong> to click in your own vortices
          (Shift+click for clockwise ones).
        </p>
        <VortexDynamics />
        <DeepDive title="Point Vortex Dynamics" accentColor="blue">
          <p>
            Point vortices are the simplest model of concentrated vorticity. Each vortex
            induces a velocity on every other vortex (but not itself) via the 2D Biot-Savart law:
            the induced velocity is perpendicular to the line connecting the two vortices, with
            magnitude &Gamma;/(2&pi;r).
          </p>
          <p>
            This leads to remarkable dynamics. Two like-signed vortices orbit each other.
            Two opposite-signed vortices of equal strength (a dipole) translate
            in a straight line. More complex configurations produce periodic leapfrogging
            or chaotic motion.
          </p>
        </DeepDive>
        <DeepDive title="Helmholtz Vortex Theorems" accentColor="blue">
          <p>
            Hermann von Helmholtz established three fundamental theorems about vortex motion
            in an ideal (inviscid) fluid (1858):
          </p>
          <ol className="space-y-2 list-decimal list-inside">
            <li>
              <strong>Vortex lines move with the fluid.</strong> A vortex line (a curve everywhere
              tangent to the vorticity vector) is a material line — it is always composed of the
              same fluid particles.
            </li>
            <li>
              <strong>The strength of a vortex tube is constant.</strong> The circulation around
              any cross-section of a vortex tube (a bundle of vortex lines) is the same. Vortex
              tubes cannot end in the interior of the fluid — they must close on themselves,
              extend to the boundary, or extend to infinity.
            </li>
            <li>
              <strong>Vortex strength is preserved in time.</strong> The circulation of a vortex
              tube does not change as the fluid evolves — a consequence of Kelvin&apos;s circulation
              theorem.
            </li>
          </ol>
          <p className="italic">
            These theorems explain why smoke rings maintain their structure, why tornadoes are
            tube-shaped, and why trailing vortices from aircraft wings persist for miles
            behind the plane.
          </p>
        </DeepDive>
      </section>
    </FluidsPageLayout>
  );
}
