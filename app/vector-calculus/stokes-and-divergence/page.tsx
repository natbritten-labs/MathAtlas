import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FluxThroughSurface } from '@/components/Calculus/Vector/Stokes/FluxThroughSurface';
import { DivergenceTheorem } from '@/components/Calculus/Vector/Stokes/DivergenceTheorem';
import { StokesNet } from '@/components/Calculus/Vector/Stokes/StokesNet';

export const metadata: Metadata = {
  title: 'Stokes and the Divergence Theorem | Vector Calculus | MathAtlas',
  description:
    'Interactive flux through surfaces in 3D, Gauss’s law with sources and sinks inside a closed surface, and Stokes’ theorem on a butterfly net whose every shape gives the same answer.',
};

export default function StokesAndDivergencePage() {
  return (
    <VectorCalculusPageLayout slug="stokes-and-divergence">
      <PageHeader title="Stokes and the Divergence Theorem" theme="purple">
        <p>
          Green’s theorem has two big siblings in space. The divergence theorem weighs everything flowing out through a
          closed surface against the sources inside it. Stokes’ theorem says that the swirl threading a surface depends
          only on its rim, so a flat disk and a long, rippling butterfly net on the same hoop catch exactly the same
          amount. Both are the fundamental theorem of calculus, one dimension up.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Flux Through a Surface"
          theme="purple"
          description={
            <p>
              Choose a field and a surface, then tilt, turn and lift the surface. Its colour shows where the flow crosses
              along the yellow normals and where against them; the readout adds it all up. In the uniform field, tilt the
              disk and compare the flux with πR² cos α.
            </p>
          }
        />
        <FluxThroughSurface />
        <DeepDive title="Surface Integrals and Flux" accentColor="purple">
          <p>
            An oriented surface S comes with a choice of unit normal n at each point. If F is the velocity of a fluid,
            the volume crossing a small patch of area dS per unit time is the patch times the normal component of the
            velocity, F · n dS: flow along the surface carries nothing across. Adding up gives the flux,
          </p>
          <p className="text-center font-mono">∬<sub>S</sub> F · n dS = ∬<sub>D</sub> F(r(u, v)) · (r<sub>u</sub> × r<sub>v</sub>) du dv</p>
          <p>
            where r(u, v) parametrises S over a region D of the (u, v)-plane. The cross product does two jobs at once: its
            direction is the normal and its length |r<sub>u</sub> × r<sub>v</sub>| is the area stretch, the same Jacobian idea as in the
            change-of-variables lesson. Reversing the orientation flips the sign.
          </p>
          <p>
            For a uniform field of strength |F| crossing a flat disk of area A whose normal makes angle α with F, the flux
            is |F| A cos α, the same cos α as in the dot product. For the point source F = r/|r|³ the flux through a
            surface is the solid angle it subtends at the source: 2π for a hemisphere centred on it, 4π for any closed
            surface around it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sources Inside a Balloon"
          theme="purple"
          description={
            <p>
              Drag the white handle at the centre of the sphere or box, or use the sliders, and resize it. The outward flux
              through the surface always matches what is inside. Slide it across a charge and watch the flux jump, then add
              sources and sinks of your own.
            </p>
          }
        />
        <DivergenceTheorem />
        <DeepDive title="The Divergence Theorem and Gauss’s Law" accentColor="purple">
          <p>
            Let E be a solid region whose boundary ∂E is a closed surface with outward normal n, and let F have continuous
            partial derivatives on E. Then
          </p>
          <p className="text-center font-mono">∯<sub>∂E</sub> F · n dS = ∭<sub>E</sub> div F dV, with div F = ∂P/∂x + ∂Q/∂y + ∂R/∂z</p>
          <p>
            The proof idea is the tile argument behind <Link href="/vector-calculus/greens-theorem" className="text-purple-600 dark:text-purple-400 hover:underline">Green’s theorem</Link>, in three dimensions. Cut E into tiny boxes. The net
            outflow from one box of volume ΔV is close to div F ΔV, which is what divergence means. Where two boxes meet,
            the flow out of one is the flow into the other, so the inner faces cancel, and the sum over all boxes is the
            flux through the outer surface.
          </p>
          <p>
            The field of a point charge, q(r − p)/|r − p|³, has zero divergence everywhere except at p, where it is not
            defined. All of its divergence is concentrated at the charge, with total 4πq, so the flux out of any closed
            surface is 4π times the charge inside: charges outside send in exactly as much as they let out. In SI units,
            with E = q(r − p)/(4πε₀|r − p|³), this is Gauss’s law, ∯ E · n dS = Q/ε₀, one of Maxwell’s equations.
          </p>
          <p>
            The theorem was found more than once. Lagrange used a special case in 1762 and Gauss proved cases of it in
            1813; Mikhail Ostrogradsky gave a general proof in 1826, and in Russian it is still called Ostrogradsky’s
            theorem.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Net on the Same Rim"
          theme="purple"
          description={
            <p>
              The golden rim is fixed. Reshape the net hanging from it with the sliders, or press Morph, and watch the
              colours shift while the flux of the curl stays exactly equal to the circulation round the rim. Try each
              field, or type your own.
            </p>
          }
        />
        <StokesNet />
        <DeepDive title="Stokes’ Theorem" accentColor="purple">
          <p>
            Let S be an oriented surface whose boundary is a closed curve C, oriented so that, walking along C with your
            head pointing along n, the surface is on your left: the right-hand rule. For F with continuous partial
            derivatives,
          </p>
          <p className="text-center font-mono">∬<sub>S</sub> (curl F) · n dS = ∮<sub>C</sub> F · dr, with curl F = (R<sub>y</sub> − Q<sub>z</sub>, P<sub>z</sub> − R<sub>x</sub>, Q<sub>x</sub> − P<sub>y</sub>)</p>
          <p>
            When S is flat, in the xy-plane, only the third component of the curl counts and this is Green’s theorem. The
            proof idea is the same as before: tile S by tiny patches, each with circulation close to (curl F) · n times its
            area, and let the shared edges cancel.
          </p>
          <p>
            Why does the shape of the net not matter? Two nets on the same rim together enclose a solid. The divergence of
            a curl is always zero, so by the divergence theorem the flux of curl F out through the closed surface is zero:
            whatever enters through one net leaves through the other. Curl fields are the ones whose flux depends only on
            the boundary.
          </p>
          <p>
            The theorem first appeared in a letter from William Thomson, later Lord Kelvin, to George Gabriel Stokes in
            1850. Stokes set it as a question in the Cambridge Smith’s Prize examination of 1854, and his name stuck.
          </p>
        </DeepDive>
        <DeepDive title="One Theorem, Four Faces" accentColor="purple">
          <p>Set side by side, the great theorems of this module and the fundamental theorem of calculus all say one thing:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              Fundamental theorem of calculus: ∫ₐᵇ f′(x) dx = f(b) − f(a). An interval, and its two endpoints.
            </li>
            <li>Gradient theorem: ∫<sub>C</sub> ∇φ · dr = φ(B) − φ(A). A curve, and its two endpoints.</li>
            <li>Green and Stokes: ∬<sub>S</sub> (curl F) · n dS = ∮<sub>∂S</sub> F · dr. A surface, and its boundary curve.</li>
            <li>Divergence theorem: ∭<sub>E</sub> div F dV = ∯<sub>∂E</sub> F · n dS. A solid, and its boundary surface.</li>
          </ul>
          <p>
            In each, a derivative integrated over a region equals the original quantity integrated over the region’s
            boundary, with matching orientations (the endpoints count with signs, − at a and + at b). In the language of
            differential forms, developed by Élie Cartan, gradient, curl and divergence are all one operation, the
            exterior derivative d, and the four statements become a single one, often called the generalized Stokes
            theorem:
          </p>
          <p className="text-center font-mono">∫<sub>Ω</sub> dω = ∫<sub>∂Ω</sub> ω</p>
          <p>
            Here Ω is a compact oriented k-dimensional manifold with boundary, in any number of dimensions, ∂Ω its boundary
            with the induced orientation, and ω a smooth form of degree k − 1. Two more facts fit the same pattern: a
            boundary has no boundary of its own, and d applied twice gives zero, which in three dimensions is curl(∇φ) = 0
            and div(curl F) = 0. The edge of a region knows the total of the derivative inside, and that is what calculus
            has been about since the very first secant line.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            Flux ∬<sub>S</sub> F · n dS = ∬ F(r(u, v)) · (r<sub>u</sub> × r<sub>v</sub>) du dv measures how much flows through an oriented surface; only
            the normal component counts.
          </li>
          <li>
            Divergence theorem: the outward flux through a closed surface equals ∭ div F dV. For point charges that is 4π
            times the charge inside: Gauss’s law.
          </li>
          <li>
            Stokes’ theorem: ∬<sub>S</sub> (curl F) · n dS = ∮<sub>∂S</sub> F · dr, so every surface with the same rim, oriented by the
            right-hand rule, carries the same flux of curl F.
          </li>
          <li>
            The fundamental theorem of calculus, the gradient theorem, Green, Stokes and the divergence theorem are one
            statement: ∫<sub>Ω</sub> dω = ∫<sub>∂Ω</sub> ω.
          </li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
