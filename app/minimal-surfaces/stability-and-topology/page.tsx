import type { Metadata } from 'next';
import { MinimalSurfacesPageLayout } from '@/components/MinimalSurfaces/MinimalSurfacesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GenusGallery } from '@/components/MinimalSurfaces/StabilityTopology/GenusGallery';

export const metadata: Metadata = {
  title: 'Stability & Topology | Minimal Surfaces & Soap Films | MathAtlas',
  description:
    'When minimal surfaces are stable, genus considerations, and the Costa surface.',
};

export default function StabilityAndTopologyPage() {
  return (
    <MinimalSurfacesPageLayout slug="stability-and-topology">
      <PageHeader title="Stability & Topology" theme="cyan">
        <p>
          For over a century, mathematicians thought they had found every complete minimal
          surface without self-crossings and with finitely many holes and ends. Then in 1984,
          Celso Costa found one with a handle.
        </p>
      </PageHeader>

      {/* Demo: Genus Gallery */}
      <section className="space-y-4">
        <SectionHeader
          title="Minimal Surfaces by Genus"
          theme="cyan"
          description={
            <p>
              Click through the catenoid, helicoid, Enneper, and Scherk surfaces (genus 0, in
              cyan), then the Costa surface (genus 1, in violet), and compare their genus, ends,
              and year.
            </p>
          }
        />
        <GenusGallery />
        <DeepDive title="Stability Criterion" accentColor="cyan">
          <p>
            Not all minimal surfaces are created equal. Some are <strong>stable</strong> — small
            perturbations increase area, so the surface sits in a true energy valley. Others are
            <strong> unstable</strong> — saddle points of the area functional that can lower their
            energy by deforming.
          </p>
          <p>
            A minimal surface is stable if the second variation of area is non-negative for
            all compactly supported normal variations. The only complete stable minimal surface
            in R³ is the <strong>plane</strong> (do Carmo–Peng, Fischer-Colbrie–Schoen, 1979).
          </p>
        </DeepDive>
        <DeepDive title="The Costa Surface" accentColor="cyan">
          <p>
            The topology of a minimal surface — its genus, number of ends, and embeddedness —
            profoundly constrains what shapes are possible. For over a century, mathematicians
            believed the plane, catenoid, and helicoid were the only complete, embedded minimal
            surfaces of finite topology. Then in 1984, Celso Costa shattered this belief.
          </p>
          <p>
            The <strong>Costa surface</strong> (1984) is a complete, embedded minimal surface of genus 1
            with three ends: two catenoidal and one planar. Its discovery opened the floodgates
            to the Costa–Hoffman–Meeks family of every genus.
          </p>
        </DeepDive>
        <DeepDive title="Classification of Complete Embedded Minimal Surfaces" accentColor="cyan">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-foreground/80">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 font-medium text-foreground">Genus</th>
                  <th className="text-left py-2 pr-4 font-medium text-foreground">Ends</th>
                  <th className="text-left py-2 font-medium text-foreground">Examples</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4 font-mono">0</td>
                  <td className="py-2 pr-4">1</td>
                  <td className="py-2">Plane, Helicoid</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4 font-mono">0</td>
                  <td className="py-2 pr-4">2</td>
                  <td className="py-2">Catenoid</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4 font-mono">0</td>
                  <td className="py-2 pr-4">∞ (periodic)</td>
                  <td className="py-2">Scherk</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 pr-4 font-mono text-violet-600 dark:text-violet-400">1</td>
                  <td className="py-2 pr-4">3</td>
                  <td className="py-2 text-violet-600 dark:text-violet-400">Costa surface (1984)</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4 font-mono text-violet-600 dark:text-violet-400">k ≥ 1</td>
                  <td className="py-2 pr-4">3</td>
                  <td className="py-2 text-violet-600 dark:text-violet-400">Costa–Hoffman–Meeks family</td>
                </tr>
              </tbody>
            </table>
          </div>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li><strong>Stability:</strong> Only the plane is a complete stable minimal surface in R³.</li>
          <li><strong>Costa surface (1984):</strong> First new complete embedded example since the 19th century.</li>
          <li><strong>Three ends:</strong> Two catenoidal ends and one planar end, genus 1.</li>
          <li><strong>Infinite families:</strong> Costa–Hoffman–Meeks surfaces exist for every genus ≥ 1.</li>
        </ul>
      </SummaryCard>
    </MinimalSurfacesPageLayout>
  );
}
