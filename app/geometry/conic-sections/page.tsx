import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GeometryPageLayout } from '@/components/Geometry/GeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SliceACone } from '@/components/Geometry/Conics/SliceACone';
import { StringAndFocus } from '@/components/Geometry/Conics/StringAndFocus';
import { BouncingLight } from '@/components/Geometry/Conics/BouncingLight';

export const metadata: Metadata = {
  title: 'Conic Sections | Geometry and Trigonometry | MathAtlas',
  description:
    'Slice a cone and four curves fall out: circle, ellipse, parabola and hyperbola. Find their foci with Dandelin’s spheres, draw an ellipse with a loop of string, follow planets and comets, and bounce light off conic mirrors.',
};

const LINK = 'text-primary underline underline-offset-2';
const FORMULA = 'overflow-x-auto whitespace-nowrap text-center';

export default function ConicSectionsPage() {
  return (
    <GeometryPageLayout slug="conic-sections">
      <PageHeader title="Conic Sections" theme="blue">
        <p>
          Cut a cone with a flat plane and the edge of the cut is one of four curves: a circle, an ellipse, a parabola or a
          hyperbola. The Greeks studied them for their own sake; two thousand years later they turned out to be the paths of
          planets and comets and the shapes of dishes, lenses and mirrors.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Slice a Cone"
          theme="blue"
          description={
            <p>
              Tilt the plane and watch the cut turn from circle to ellipse to parabola to hyperbola; slide it through the apex
              for the degenerate cases. Then switch on Dandelin’s spheres and drag P round the curve.
            </p>
          }
        />
        <SliceACone />
        <DeepDive title="Menaechmus, Apollonius and Dandelin’s spheres" accentColor="blue">
          <p>
            <strong>Which curve you get</strong> depends only on how the tilt of the plane compares with the slope of the
            cone’s side. Tilted less than the side, the plane cuts clean across one half of the cone: an ellipse (a circle
            if it is level). Exactly as steep as the side, it runs parallel to one line of the cone and never closes: a
            parabola. Steeper, it cuts both halves: a hyperbola, with two branches. With the plane tilted τ from level and
            the cone’s half-angle α, the eccentricity is e = sin τ / cos α, which is less than 1, equal to 1 or more than 1
            in exactly those three cases. Through the apex the curves collapse to a point, a line or two crossing lines.
          </p>
          <p>
            <strong>History.</strong> Menaechmus, in the 4th century BCE, is credited with discovering these curves, in work
            on the old problem of doubling the cube: according to later Greek commentators, where two of them cross gives the
            side of a cube with twice the volume of a given one. Apollonius of Perga (c. 262–190 BCE) wrote the{' '}
            <em>Conics</em> in eight books, of which seven survive, and gave the curves their names: ellipse, “falling
            short”; parabola, “alongside”; hyperbola, “exceeding”, from the way a certain square falls short of, matches or
            exceeds a certain rectangle. See also:{' '}
            <Link href="/galois-theory" className={LINK}>
              Galois Theory
            </Link>
            , for why doubling the cube cannot be done with straightedge and compass alone.
          </p>
          <p>
            <strong>Dandelin’s proof (1822).</strong> Germinal Pierre Dandelin noticed that the foci can be found with two
            spheres inside the cone, each touching the cone along a circle and the plane at a single point. Take any point P
            on an ellipse, and the line of the cone through P; it meets the two circles at Q<sub>1</sub> and Q<sub>2</sub>.
            The key fact: <em>all tangents from a point to a sphere have the same length.</em> PF<sub>1</sub> and PQ
            <sub>1</sub> are both tangents from P to the first sphere, so PF<sub>1</sub> = PQ<sub>1</sub>; likewise PF
            <sub>2</sub> = PQ<sub>2</sub>. So PF<sub>1</sub> + PF<sub>2</sub> = PQ<sub>1</sub> + PQ<sub>2</sub> = Q
            <sub>1</sub>Q<sub>2</sub>, the distance between the two circles measured along the cone, which is the same for
            every line of the cone. That is the focus property of the ellipse, proved for every ellipse at once. For a
            hyperbola the spheres sit in opposite halves of the cone and the same argument gives a constant difference.
          </p>
          <p>
            The plane of each touching circle meets the cutting plane in a line, the <strong>directrix</strong>. If P is a
            height h above that circle’s plane, then PQ = h / cos α along the cone, and the distance PD from P to the
            directrix, measured in the cutting plane, is h / sin τ. So PF / PD = sin τ / cos α = e for every point of the
            curve, which is the focus–directrix definition in the next demo.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="String and Focus"
          theme="blue"
          description={
            <p>
              Drag the pencil round two pins and watch the sum of the two distances stay put. Then slide one number, e, to
              turn an ellipse into a parabola and a hyperbola, and watch the same curve carry Mars and Halley’s Comet round the
              Sun.
            </p>
          }
        />
        <StringAndFocus />
        <DeepDive title="Two definitions, one number, one equation" accentColor="blue">
          <p>
            <strong>The gardener’s ellipse.</strong> A pencil held taut in a loop round two pins keeps PF<sub>1</sub> + PF
            <sub>2</sub> fixed, at 2a, so it draws an ellipse with the pins as foci. At the end B of the short axis the two
            distances are equal, so each is a; the centre O, the focus F and B make a right triangle with hypotenuse a and
            legs b and c, so a<sup>2</sup> = b<sup>2</sup> + c<sup>2</sup>. The eccentricity e = c / a runs from 0 (pins
            together, a circle) towards 1 (pins as far apart as the string allows).
          </p>
          <p>
            <strong>Focus and directrix.</strong> The curve of points whose distance from a point F is e times their
            distance from a line is an ellipse when e &lt; 1, a parabola when e = 1 and a hyperbola when e &gt; 1. Pappus of
            Alexandria stated this property; Dandelin’s spheres (above) show it gives the same curves as the cone. So
            eccentricity is the one number that sorts the conics, and it fixes the shape completely: every parabola has
            e = 1, so all parabolas are the same shape, enlarged or shrunk. With the focus at the origin the curve is
          </p>
          <p className={FORMULA}>r = ℓ / (1 + e cos θ)</p>
          <p>
            where ℓ is the distance from the focus to the curve measured square to the axis. Johannes Kepler published in
            1609, in <em>Astronomia Nova</em>, that Mars moves on an ellipse with the Sun at one focus. Newton later showed
            that gravity falling off as the inverse square of distance makes every orbit a conic of exactly this form. See
            also:{' '}
            <Link href="/classical-mechanics/gravity-and-orbits" className={LINK}>
              Gravity and Orbits
            </Link>
            .
          </p>
          <p>
            <strong>One equation.</strong> In coordinates every conic has an equation of degree two, Ax<sup>2</sup> + Bxy +
            Cy<sup>2</sup> + Dx + Ey + F = 0, and every such equation is a conic (or a degenerate one: a point, lines, or
            nothing). The sign of B<sup>2</sup> − 4AC tells which: negative for an ellipse, zero for a parabola, positive for
            a hyperbola. The third demo shows it for each mirror.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Bouncing Light"
          theme="blue"
          description={
            <p>
              Pick a mirror and watch rays from a focus, or heading for one, all meet. Then drag the source away from the
              focus, or try the circle, and watch the meeting point blur.
            </p>
          }
        />
        <BouncingLight />
        <DeepDive title="Why the focus works" accentColor="blue">
          <p>
            <strong>The ellipse.</strong> Let P be a point on an ellipse with foci F<sub>1</sub> and F<sub>2</sub>, and
            draw the tangent at P. Every other point X of the tangent lies outside the ellipse, so XF<sub>1</sub> + XF
            <sub>2</sub> is more than 2a = PF<sub>1</sub> + PF<sub>2</sub>. So of all the routes from F<sub>1</sub> to the
            tangent line and on to F<sub>2</sub>, the one through P is the shortest. The shortest such route makes equal
            angles with the line (reflect F<sub>2</sub> in the line, and the shortest route becomes a straight one, the
            observation attributed to Heron of Alexandria). So PF<sub>1</sub> and PF<sub>2</sub> make equal angles with the
            tangent, and light from F<sub>1</sub> bounces to F<sub>2</sub>. The same argument with a difference instead of
            a sum gives the hyperbola, and for the parabola the tangent at P makes equal angles with PF and with the line
            from P straight to the directrix, which is parallel to the axis.
          </p>
          <p>
            <strong>Mirrors at work.</strong> A satellite dish or a radio telescope is a paraboloid, the surface made by
            spinning a parabola round its axis, so signals arriving parallel to the axis all meet at the receiver at its
            focus; a headlight runs the same path backwards. A circular mirror is easier to make, and near its axis it
            behaves almost like a parabola with its focus halfway to the centre, but rays further out cross short of that
            point: the blur in the demo is called spherical aberration. Telescopes in the Cassegrain design put a small
            convex hyperbolic mirror in front of the main mirror’s focus, so that the light goes back through a hole in the
            main mirror to the eyepiece.
          </p>
          <p>
            <strong>A legend.</strong> Archimedes is said to have set fire to Roman ships at the siege of Syracuse with
            burning mirrors. The story appears only in writers centuries after his death, and is best treated as legend;
            whether it could work at all has been argued over, and tested, ever since.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>A plane tilted less than the cone’s side cuts an ellipse, as steep a parabola, steeper a hyperbola.</li>
          <li>An ellipse keeps PF₁ + PF₂ constant, a hyperbola keeps |PF₁ − PF₂| constant, and Dandelin’s spheres prove both.</li>
          <li>Every conic is the set of points with PF = e · PD, and the eccentricity e sorts them: 0, below 1, 1, above 1.</li>
          <li>Light from one focus of an ellipse reaches the other, and parallel light into a parabola meets at its focus.</li>
        </ul>
      </SummaryCard>
    </GeometryPageLayout>
  );
}
