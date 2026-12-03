import React from 'react';
import type { Metadata } from 'next';
import { VectorCalculusPageLayout } from '@/components/Calculus/Vector/VectorCalculusPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PaddleWheel } from '@/components/Calculus/Vector/Green/PaddleWheel';
import { GreensTiles } from '@/components/Calculus/Vector/Green/GreensTiles';
import { Planimeter } from '@/components/Calculus/Vector/Green/Planimeter';

export const metadata: Metadata = {
  title: 'Curl, Divergence and Green’s Theorem | Vector Calculus | MathAtlas',
  description:
    'Interactive Green’s theorem: a paddle wheel that measures curl, dye that measures divergence, tiny circulations that cancel to leave the boundary, and Amsler’s polar planimeter measuring area by walking round it.',
};

export default function GreensTheoremPage() {
  return (
    <VectorCalculusPageLayout slug="greens-theorem">
      <PageHeader title="Curl, Divergence and Green’s Theorem" theme="purple">
        <p>
          Drop a tiny paddle wheel into a stream and it may turn; drop a blob of dye and it may swell. Those two
          responses are the curl and the divergence of the flow, and Green’s theorem says that adding them up over a
          region gives exactly what happens at its edge. Inside, everything cancels. Engineers built that cancellation
          in brass: an instrument that measures the area of any shape by running a pointer once round its outline.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Paddle Wheel and the Dye"
          theme="purple"
          description={
            <p>
              Drag the paddle wheel anywhere in the flow and let go to release a ring of dye. The wheel’s turning measures
              curl, the dye’s swelling measures divergence. Compare the shear flow, whose straight streamlines still turn
              the wheel, with the vortex, whose circular streamlines do not.
            </p>
          }
        />
        <PaddleWheel />
        <DeepDive title="Curl and Divergence as Rates" accentColor="purple">
          <p>
            For a plane field F = (P, Q), both derivatives are limits of small loop integrals. Take a small circle C<sub>r</sub>{' '}
            of radius r about a point p, enclosing area πr²:
          </p>
          <p className="text-center font-mono">curl F(p) = ∂Q/∂x − ∂P/∂y = lim<sub>r→0</sub> (1/πr²) ∮<sub>C<sub>r</sub></sub> F · dr</p>
          <p className="text-center font-mono">div F(p) = ∂P/∂x + ∂Q/∂y = lim<sub>r→0</sub> (1/πr²) ∮<sub>C<sub>r</sub></sub> F · n ds</p>
          <p>
            The circulation ∮ F · dr adds up the flow along the rim of the wheel. Dividing by the rim length 2πr gives the
            average tangential speed, and dividing again by r turns it into an angular velocity: Γ/(2πr²), which tends
            to curl F/2. The factor of two is no accident. A rigid rotation with angular velocity ω has F = ω(−y, x)
            and curl 2ω: a wheel carried round by it turns at ω, like the Moon keeping one face to the Earth.
          </p>
          <p>
            The shear flow F = (y, 0) has straight streamlines, yet water above the wheel moves faster than water below,
            so curl F = −1 and it turns clockwise. The vortex F = (−y, x)/(x² + y²) does the opposite: its streamlines are
            circles, but the speed falls off as 1/r, and the faster inner edge and the longer, slower outer edge balance
            exactly. Its curl is zero everywhere except at the centre, where the field is not defined; a wheel whose
            rim encloses the centre picks up circulation 2π.
          </p>
          <p>
            Divergence is a rate of change of area. A small patch of fluid of area A carried by the flow obeys
            dA/dt ≈ (div F) A, so in a field of constant divergence the area grows exponentially, as the dye does in the
            source. Where div F = 0 the flow is incompressible: the dye is sheared and stretched but keeps its area.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Tiny Circulations Cancel"
          theme="purple"
          description={
            <p>
              Each little square carries its own circulation, drawn as arrows round its edges. Press Cancel and watch the
              shared inner edges vanish in pairs. Only the boundary survives, and the three totals agree. Refine the grid,
              drag your own region, or switch to the flux form.
            </p>
          }
        />
        <GreensTiles />
        <DeepDive title="Green’s Theorem" accentColor="purple">
          <p>
            Let R be a region in the plane bounded by a piecewise smooth simple closed curve C, traversed
            counterclockwise (so the region is on the left), and let P and Q have continuous partial derivatives on and
            inside C. Then
          </p>
          <p className="text-center font-mono">∮<sub>C</sub> P dx + Q dy = ∬<sub>R</sub> (∂Q/∂x − ∂P/∂y) dA</p>
          <p>
            Applied to the field (−Q, P) it gives the flux form, the divergence theorem in the plane:
          </p>
          <p className="text-center font-mono">∮<sub>C</sub> F · n ds = ∬<sub>R</sub> (∂P/∂x + ∂Q/∂y) dA</p>
          <p>
            For a rectangle [a, b] × [c, d] the proof is the fundamental theorem of calculus, once in each direction:
            ∬ ∂Q/∂x dx dy = ∫<sub>c</sub><sup>d</sup> (Q(b, y) − Q(a, y)) dy, which is the line integral of Q dy up the right side and down
            the left, and the ∂P/∂y term gives the bottom and top. Glue rectangles together and the shared edges cancel,
            just as in the demo; a limiting argument handles curved boundaries. The demo’s three readouts are computed
            independently, the double integral by slicing the region, so their agreement is a real check.
          </p>
          <p>
            With P = −y/2 and Q = x/2 the curl is 1, which turns area into a line integral: A = ½∮(x dy − y dx). It is
            the shoelace formula for polygons, and the principle of the planimeter below.
          </p>
          <p>
            The theorem carries the name of George Green, a self-taught miller’s son from Nottingham, whose 1828 essay on
            electricity and magnetism contained closely related integral identities. The plane statement in today’s form
            was given by Cauchy in 1846 and proved by Riemann in his doctoral thesis of 1851.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Planimeter"
          theme="purple"
          description={
            <p>
              Drag the tracer once round a shape, or press Auto-trace. The arms follow, and the green wheel can only roll
              sideways to its arm. When the loop closes, its reading times the arm length is the area. Try a freehand
              loop, and move the pole inside a shape to see what changes.
            </p>
          }
        />
        <Planimeter />
        <DeepDive title="Measuring Area by Walking Round It" accentColor="purple">
          <p>
            The polar planimeter was invented in 1854 by the Swiss instrument maker Jakob Amsler, and for more than a
            century engineers, surveyors and naval architects used it to measure areas on maps, indicator diagrams and
            ship drawings by tracing their outlines.
          </p>
          <p>
            Why it works: let the tracer arm have length b, direction u and normal n. As the arm moves it sweeps out area
            at the rate b (n · v), where v is the velocity of its midpoint. The wheel, on the arm at distance c from the
            elbow, rolls by n · dW = n · dE + c dθ, where θ is the angle of the arm. Adding up round a closed trace,
          </p>
          <p className="text-center font-mono">area(tracer) − area(elbow) = b · roll + b(b/2 − c) Δθ</p>
          <p>
            With the pole outside the shape, the elbow just swings back and forth along its arc, enclosing no area, and the
            arm ends at its starting angle, Δθ = 0. So the area is exactly b times the roll, wherever the wheel sits on the
            arm. With the pole inside, both arms go once round and the constant π(a² + b² − 2bc), the area of the
            so-called zero circle, has to be added.
          </p>
          <p>
            In the language of Green’s theorem: when the tracer is at T, let N(T) be the unit normal to the arm. The wheel
            computes ∮ N · dr, and one can check that curl N = 1/b throughout the reachable ring, so the reading is the
            area divided by b. The machine never looks inside the shape.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="purple">
        <ul className="space-y-2 text-sm">
          <li>
            Curl F = ∂Q/∂x − ∂P/∂y is circulation per unit area: a tiny paddle wheel turns at curl/2. It need not match
            how curved the streamlines look.
          </li>
          <li>Div F = ∂P/∂x + ∂Q/∂y is outward flux per unit area: the rate at which a small blob of fluid grows.</li>
          <li>
            Green’s theorem: ∮<sub>C</sub> P dx + Q dy = ∬<sub>R</sub> (∂Q/∂x − ∂P/∂y) dA, because inner edges cancel in pairs; the flux form
            does the same for divergence.
          </li>
          <li>Area is a boundary integral, A = ½∮(x dy − y dx): the planimeter and the shoelace formula both use it.</li>
        </ul>
      </SummaryCard>
    </VectorCalculusPageLayout>
  );
}
