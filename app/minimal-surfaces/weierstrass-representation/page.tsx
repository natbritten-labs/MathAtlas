import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WeierstrassBuilder } from '@/components/MinimalSurfaces/Weierstrass/WeierstrassBuilder';
import { GaussMapVisualizer } from '@/components/MinimalSurfaces/Weierstrass/GaussMapVisualizer';
import { AssociateFamilyGeneralized } from '@/components/MinimalSurfaces/Weierstrass/AssociateFamilyGeneralized';

export const metadata: Metadata = {
  title: 'The Weierstrass Representation | Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'Build minimal surfaces from complex analysis using the Weierstrass (g, η) construction.',
};

export default function WeierstrassRepresentationPage() {
  return (
    <MinimalSurfacesPageLayout slug="weierstrass-representation">
      <PageHeader title="The Weierstrass Representation" theme="cyan">
        <p>
          Feed two ingredients from complex analysis into one formula and out comes a minimal
          surface. Change the ingredients and you get a different surface.
        </p>
      </PageHeader>

      {/* Demo 1: Weierstrass Builder */}
      <section className="space-y-4">
        <SectionHeader
          title="Weierstrass Builder"
          theme="cyan"
          description={
            <p>
              Pick a preset &mdash; catenoid, helicoid, Enneper, or Scherk &mdash; to see the
              surface beside a coloring of its Gauss map g(z): hue shows the angle of g(z),
              brightness its size.
            </p>
          }
        />
        <WeierstrassBuilder />
        <DeepDive title="The Representation Formula" accentColor="cyan">
          <p>
            The <strong>Weierstrass representation</strong> is a remarkable bridge between
            complex analysis and differential geometry. It shows that every minimal surface can
            be constructed from a pair of complex-analytic data: a meromorphic function{' '}
            <code className="mx-1 px-1 bg-secondary rounded">g</code> (the
            stereographic Gauss map) and a holomorphic 1-form{' '}
            <code className="mx-1 px-1 bg-secondary rounded">η</code>.
          </p>
          <p>
            This construction is extraordinarily powerful: by choosing different (g, η) pairs,
            you can generate every known minimal surface — and discover new ones.
          </p>
          <p>
            Given a meromorphic function <code className="mx-1 px-1 bg-secondary rounded">g</code> and
            a holomorphic 1-form <code className="mx-1 px-1 bg-secondary rounded">η = f(z)dz</code>,
            the minimal surface is:
          </p>
          <div className="p-3 bg-muted/50 rounded font-mono text-sm space-y-1">
            <p>X₁ = Re ∫ (1 - g²) η</p>
            <p>X₂ = Re ∫ i(1 + g²) η</p>
            <p>X₃ = Re ∫ 2g η</p>
          </div>
        </DeepDive>
      </section>

      {/* Demo 2: Gauss Map */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Gauss Map Visualizer"
          theme="cyan"
          description={
            <p>
              Follow the orange dot across the Enneper surface on the left and watch its normal
              direction trace a path on the sphere on the right.
            </p>
          }
        />
        <GaussMapVisualizer />
        <DeepDive title="Gauss Map Visualizer" accentColor="cyan">
          <p>
            The function g in the Weierstrass
            representation is exactly the stereographic projection of this normal — a deep
            connection between complex analysis and geometry.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Associate Family */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Associate Family"
          theme="cyan"
          description={
            <p>
              Press Animate to watch the catenoid bend into the helicoid without stretching, then
              try the Enneper family.
            </p>
          }
        />
        <AssociateFamilyGeneralized />
        <DeepDive title="Associate Family" accentColor="cyan">
          <p>
            Multiplying η by <code className="px-1 bg-secondary rounded text-sm">e^(iθ)</code> rotates
            through the <strong>associate family</strong> — a continuous family of isometric
            minimal surfaces. The most famous example morphs the catenoid (θ = 0) into the
            helicoid (θ = π/2).
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>Weierstrass data:</strong> A pair (g, η) of complex-analytic objects determines a minimal surface.</li>
          <li><strong>g = Gauss map:</strong> The meromorphic function is the stereographic projection of the unit normal.</li>
          <li><strong>Associate family:</strong> Rotating η by e<sup>iθ</sup> gives isometric deformations (catenoid ↔ helicoid).</li>
          <li><strong>Universal construction:</strong> Every simply connected minimal surface has a Weierstrass representation.</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
