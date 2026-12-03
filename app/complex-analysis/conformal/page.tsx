import { ComplexPageLayout } from '@/components/ComplexAnalysis/ComplexPageLayout';
import { ConformalWarpDemo } from '@/components/ComplexAnalysis/ConformalWarpDemo';
import { GridTransformer } from '@/components/ComplexAnalysis/GridTransformer';
import { RiemannMappingDemo } from '@/components/ComplexAnalysis/RiemannMappingDemo';
import { JoukowskyAirfoilDemo } from '@/components/ComplexAnalysis/JoukowskyAirfoilDemo';
import {
  PageHeader,
  SummaryCard,
  InfoCard,
  GridCard,
  HighlightBox,
} from '@/components/ComplexAnalysis/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';

export default function ConformalMappingsPage() {
  return (
    <ComplexPageLayout slug="conformal">
      {/* Introduction */}
      <PageHeader title="Conformal Mappings" theme="teal">
        <p>
          Some maps bend and stretch the plane but never change an angle. Every analytic function
          with a nonzero derivative is one of them, and one of them turns a circle into a wing.
        </p>
      </PageHeader>

      {/* Demo 1: Conformal Mapping Gallery */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            1. Warp a Picture
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a map and watch the picture warp. Drag the probe anywhere in either plane: its
            tiny right angle stays a right angle, except where f′(z) = 0.
          </p>
        </div>
        <ConformalWarpDemo />
        <DeepDive title="Conformal Mappings" accentColor="orange">
          <p>
            A <strong>conformal mapping</strong> is a function that preserves angles locally. These
            transformations are not only mathematically beautiful but also incredibly useful in
            physics and engineering for solving problems in electrostatics, fluid dynamics, and
            aerodynamics.
          </p>
          <HighlightBox theme="teal" variant="strong">
            <div className="text-center text-foreground mb-2">
              <strong>Key Property:</strong> If two curves intersect at angle θ in the z-plane,
              their images intersect at the same angle θ in the w-plane!
            </div>
            <div className="text-sm text-muted-foreground text-center mt-3">
              Conformal ⟺ Analytic with f&apos;(z) ≠ 0
            </div>
          </HighlightBox>
          <p>
            Every analytic function with non-zero derivative is conformal. This deep connection
            between complex differentiability and geometry makes conformal mappings a powerful tool
            for transforming difficult problems into simple ones.
          </p>
        </DeepDive>
        <DeepDive title="The Maps in the Demo, and Their Branches" accentColor="orange">
          <div className="grid md:grid-cols-2 gap-4 mt-2">
            <GridCard title="z² and √z" theme="purple">
              z² doubles angles at 0, so the right half-plane already covers the whole w-plane. Its
              inverse √z must pick one of two roots; the principal root has Re √z ≥ 0 and jumps
              across the negative real axis, its branch cut.
            </GridCard>
            <GridCard title="eᶻ and log z" theme="blue">
              eᶻ sends vertical lines to circles and horizontal lines to rays, and repeats every 2πi.
              The principal log z = ln|z| + i Arg z, with −π &lt; Arg z ≤ π, undoes it on the strip
              −π &lt; Im z ≤ π and is cut along the negative reals.
            </GridCard>
            <GridCard title="1/z and Möbius maps" theme="green">
              w = (az + b)/(cz + d) with ad − bc ≠ 0 sends circles and lines to circles and lines.
              These are exactly the one-to-one conformal maps of the Riemann sphere onto itself,
              and any three distinct points can be sent to any other three.
            </GridCard>
            <GridCard title="Joukowsky" theme="orange">
              w = z + 1/z takes the same value at z and 1/z, so it is two-to-one. The outside of
              the unit circle covers the plane minus the slit [−2, 2] once; f′ = 1 − 1/z² vanishes
              at z = ±1, the ends of the slit.
            </GridCard>
          </div>
          <p>
            <strong>How the picture is drawn:</strong> each pixel w of the right panel is pulled back
            through the chosen inverse branch to a point z, and painted with the color the picture
            has at z. Pixels with no preimage on that branch stay dark, which is why the √z image
            is a half-plane and the log z image is a horizontal strip.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Grid Transformer */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            2. Grid Transformer
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a transformation and watch the grid deform. Perpendicular lines stay
            perpendicular everywhere except at critical points, where f&apos;(z) = 0.
          </p>
        </div>
        <GridTransformer />
        <DeepDive title="What to Look For" accentColor="orange">
          <p>
            Watch how a conformal mapping deforms a coordinate grid while{' '}
            <strong>preserving angles</strong> at every intersection:
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>Perpendicular grid lines in the z-plane remain perpendicular in the w-plane</li>
            <li>Small circles map to small ellipses (but locally look circular)</li>
            <li>The grid may stretch, compress, or rotate, but angles are always preserved</li>
            <li>Where f&apos;(z) = 0, conformality breaks down (critical points)</li>
          </ul>
        </DeepDive>
      </section>

      {/* Demo 3: Riemann Mapping Theorem */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            3. Riemann Mapping Theorem
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Choose a domain, such as a half-plane, a strip, or a wedge, and watch it map onto the
            unit disk with every angle kept intact.
          </p>
        </div>
        <RiemannMappingDemo />
        <DeepDive title="Riemann Mapping Theorem" accentColor="orange">
          <p>One of the most remarkable theorems in complex analysis:</p>
          <InfoCard title="Riemann Mapping Theorem:" theme="purple" variant="strong">
            <div className="text-center mb-2">
              Every simply connected domain (except ℂ itself) can be conformally mapped to the unit
              disk D = {'{'}z : |z| &lt; 1{'}'}.
            </div>
            <div className="text-sm text-muted-foreground text-center mt-3">
              This means any &quot;blob&quot; without holes can be smoothly transformed into a
              circle!
            </div>
          </InfoCard>
          <p>
            While the theorem guarantees existence, finding the explicit mapping is often
            challenging. Numerical methods can approximate these mappings effectively.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Joukowsky Airfoil */}
      <section className="mb-16">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-foreground mb-3">
            4. Joukowsky Airfoil Transformation
          </h2>
          <p className="text-foreground/80 text-lg leading-relaxed">
            Move the sliders to shift and resize the circle, and watch w = z + 1/z turn it into an
            airfoil with more or less thickness and camber.
          </p>
        </div>
        <JoukowskyAirfoilDemo />
        <DeepDive title="The Joukowsky Transform: w = z + 1/z" accentColor="orange">
          <p>
            One of the most spectacular applications of conformal mappings: designing aircraft
            wings!
          </p>
          <p>
            This simple formula maps circles in the z-plane to airfoil-like shapes in the w-plane!
          </p>
          <p>
            <strong>History:</strong> Developed by Russian scientist Nikolai Joukowsky in the early
            1900s, this transform helped establish the mathematical foundation for aerodynamics.
          </p>
          <p>
            <strong>How it works:</strong>
          </p>
          <ul className="list-disc list-inside ml-4">
            <li>Start with a circle passing through z = 1</li>
            <li>Apply w = z + 1/z</li>
            <li>The circle transforms into an airfoil shape</li>
            <li>
              Adjust the circle&apos;s position/size to change the airfoil&apos;s camber and
              thickness
            </li>
          </ul>
          <p>
            By studying fluid flow around the circle (easy!), we can understand flow around the
            airfoil (hard!) via the conformal mapping. This is how lift on wings was first
            calculated!
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <SummaryCard title="Why Conformal Mappings Matter" theme="rose">
        <ul className="space-y-1 list-disc list-inside">
          <li>Analytic with f&apos;(z) ≠ 0 means angles are preserved</li>
          <li>Map a hard domain to a simple one, solve there, and map back</li>
          <li>Every simply connected domain except ℂ maps conformally onto the unit disk</li>
          <li>The Joukowsky map w = z + 1/z turns circles into wing shapes</li>
        </ul>
      </SummaryCard>
    </ComplexPageLayout>
  );
}
