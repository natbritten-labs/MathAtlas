'use client';

import dynamic from 'next/dynamic';
import { FractalsPageLayout } from '@/components/Fractals/FractalsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SierpinskiTriangle } from '@/components/Fractals/Geometry/SierpinskiTriangle';
import { KochSnowflake } from '@/components/Fractals/Geometry/KochSnowflake';
import { DragonCurve } from '@/components/Fractals/Geometry/DragonCurve';
const MengerSponge = dynamic(() => import('@/components/Fractals/Geometry/MengerSponge').then(m => m.MengerSponge), { ssr: false });

export default function FractalGeometryPage() {
  return (
    <FractalsPageLayout slug="fractal-geometry">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Classic Fractals: Simple Rules, Infinite Detail
        </h2>
        <p className="text-foreground/80">
          Take a shape, apply one rule, and repeat forever. You get objects with infinite
          length in a finite space, or infinite surface and no volume at all.
        </p>
      </section>

      {/* Sierpinski Triangle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Sierpiński Triangle
        </h2>
        <p className="text-foreground/80 mb-6">
          Raise the recursion depth to keep cutting out middle triangles. Then switch to
          &quot;Chaos Game&quot;: random jumps halfway toward a corner build the same triangle.
        </p>
        <SierpinskiTriangle />
        <DeepDive title="Classic Fractals: Simple Rules, Infinite Detail" accentColor="teal">
          <p>
            The fractals on this page are constructed by simple geometric rules
            applied recursively. Each iteration adds more detail, and in the limit,
            they possess properties that seem paradoxical: infinite length in finite
            space, or infinite surface with zero volume.
          </p>
          <p>
            These objects challenged mathematicians&apos; understanding of dimension,
            measurement, and continuity - they were once called &quot;mathematical
            monsters&quot; before Mandelbrot showed they were everywhere in nature.
          </p>
        </DeepDive>
        <DeepDive title="Sierpiński Triangle" accentColor="teal">
          <p>
            Start with a triangle. Remove the middle. Repeat for each remaining
            triangle, forever. The result has zero area but infinite boundary.
            Remarkably, you can also create it with the &quot;Chaos Game&quot;.
          </p>
        </DeepDive>
      </section>

      {/* Koch Snowflake */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Koch Snowflake
        </h2>
        <p className="text-foreground/80 mb-6">
          Slide the iterations up and watch every edge sprout a bump. Notice the perimeter keeps
          growing while the area barely changes.
        </p>
        <KochSnowflake />
        <DeepDive title="Koch Snowflake" accentColor="teal">
          <p>
            Each side of a triangle is replaced with a bump, then each new segment
            gets a bump, forever. The perimeter grows without bound while the area
            converges to a finite value.
          </p>
        </DeepDive>
      </section>

      {/* Dragon Curve */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Dragon Curve
        </h2>
        <p className="text-foreground/80 mb-6">
          Raise the iterations to fold the paper strip again and again. The curve never crosses
          itself, yet it fills in a solid region.
        </p>
        <DragonCurve />
        <DeepDive title="Dragon Curve" accentColor="teal">
          <p>
            Fold a strip of paper in half repeatedly, then unfold at right angles.
            The resulting curve never crosses itself and eventually fills a region
            of the plane completely (dimension 2).
          </p>
        </DeepDive>
        <DeepDive title="Fractal Dimension" accentColor="teal">
          <p>
            The <strong>fractal dimension</strong> measures how a shape fills
            space. For self-similar fractals, we can calculate it:
          </p>
          <div className="bg-gray-100 dark:bg-gray-900 rounded p-4 font-mono text-sm">
            D = log(N) / log(S)
          </div>
          <p>
            Where N = number of copies and S = scale factor.
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm">
            <li>Sierpiński: D = log(3)/log(2) ≈ 1.585</li>
            <li>Koch: D = log(4)/log(3) ≈ 1.262</li>
            <li>Dragon: D = 2 (space-filling)</li>
            <li>Menger: D = log(20)/log(3) ≈ 2.727</li>
          </ul>
        </DeepDive>
      </section>

      {/* Menger Sponge */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Menger Sponge
        </h2>
        <p className="text-foreground/80 mb-6">
          Drag to rotate and scroll to zoom, then raise the iterations to punch out more cubes.
          Each step removes 7 of every 27 cubes.
        </p>
        <MengerSponge />
        <DeepDive title="Menger Sponge" accentColor="teal">
          <p>
            The 3D analog of the Sierpiński carpet. Divide a cube into 27 smaller
            cubes, remove the center and face centers (7 cubes), repeat. The
            limiting object has infinite surface area but zero volume.
          </p>
        </DeepDive>
        <DeepDive title="Comparing Classic Fractals" accentColor="teal">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-3 text-foreground/80">Fractal</th>
                  <th className="text-left py-2 px-3 text-foreground/80">Dimension</th>
                  <th className="text-left py-2 px-3 text-foreground/80">Area/Volume</th>
                  <th className="text-left py-2 px-3 text-foreground/80">Perimeter/Surface</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 px-3">Sierpiński</td>
                  <td className="py-2 px-3">~1.585</td>
                  <td className="py-2 px-3">0</td>
                  <td className="py-2 px-3">∞</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 px-3">Koch</td>
                  <td className="py-2 px-3">~1.262</td>
                  <td className="py-2 px-3">Finite</td>
                  <td className="py-2 px-3">∞</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <td className="py-2 px-3">Dragon</td>
                  <td className="py-2 px-3">2</td>
                  <td className="py-2 px-3">Finite (fills)</td>
                  <td className="py-2 px-3">∞</td>
                </tr>
                <tr>
                  <td className="py-2 px-3">Menger</td>
                  <td className="py-2 px-3">~2.727</td>
                  <td className="py-2 px-3">0</td>
                  <td className="py-2 px-3">∞</td>
                </tr>
              </tbody>
            </table>
          </div>
        </DeepDive>
        <DeepDive title="Beyond Mathematical Curiosity" accentColor="teal">
          <p>
            These &quot;monsters&quot; turn out to be everywhere:
          </p>
          <ul className="space-y-2">
            <li>
              <strong>Antennas</strong>: Fractal antennas (like the Sierpiński) can
              receive multiple frequencies due to their self-similarity.
            </li>
            <li>
              <strong>Lungs</strong>: The bronchial tree has fractal branching,
              maximizing surface area for gas exchange.
            </li>
            <li>
              <strong>Computer Graphics</strong>: Fractal algorithms generate
              realistic mountains, clouds, and plants.
            </li>
            <li>
              <strong>Data Compression</strong>: Fractal image compression exploits
              self-similarity in photographs.
            </li>
          </ul>
        </DeepDive>
      </section>
    </FractalsPageLayout>
  );
}
