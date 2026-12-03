'use client';

import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SurfaceGallery } from '@/components/Topology/SurfaceGallery';
import { EulerCalculator } from '@/components/Topology/EulerCalculator';
import { GenusAdjuster } from '@/components/Topology/GenusAdjuster';
import { SurfaceClassifier } from '@/components/Topology/SurfaceClassifier';

export default function SurfacesPage() {
  return (
    <TopologyPageLayout slug="surfaces">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Understanding Surfaces
        </h2>
        <p className="text-foreground/80">
          A surface looks like a flat plane up close but can curve and loop back on itself
          globally. Remarkably, a few simple numbers are enough to tell every compact surface
          apart.
        </p>
      </section>

      {/* Demo 1: Surface Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          3D Surface Gallery
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a surface and watch it rotate in 3D. Compare the two-sided sphere, torus, and
          double torus with the one-sided Mobius strip and Klein bottle.
        </p>
        <SurfaceGallery />
        <DeepDive title="3D Surface Gallery" accentColor="purple">
          <p>
            A <strong>surface</strong> is a two-dimensional manifold -- intuitively, something
            that locally looks like a flat plane, but globally can be curved and have
            interesting topology. Surfaces are classified by a few key properties: their
            genus (number of holes), whether they are orientable, and their Euler
            characteristic.
          </p>
          <p>
            One of the most beautiful results in topology is the <strong>Classification of
            Surfaces Theorem</strong>, which states that every compact surface can be
            completely classified by these properties. In this lesson, you will explore
            these concepts through interactive 3D visualizations and calculators.
          </p>
          <p>
            Explore different topological surfaces in 3D. Each surface has unique properties
            like genus (number of holes) and orientability. Select a surface to see it
            rendered and rotating in three dimensions.
          </p>
          <p>
            <strong>Key insight:</strong> The sphere, torus, and double torus are all
            orientable surfaces with genus 0, 1, and 2 respectively. The Mobius strip and
            Klein bottle are non-orientable -- they have only one side.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Euler Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Euler Characteristic Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a polyhedron and adjust its vertices, edges, and faces. Notice that V - E + F
          comes out to 2 for every shape homeomorphic to a sphere.
        </p>
        <EulerCalculator />
        <DeepDive title="Euler Characteristic Calculator" accentColor="purple">
          <p>
            The Euler characteristic is a topological invariant defined as V - E + F
            (vertices minus edges plus faces). For any polyhedron homeomorphic to a sphere,
            the Euler characteristic equals 2. Select a polyhedron and adjust its values.
          </p>
          <p>
            <strong>Key insight:</strong> The Euler characteristic is a topological
            invariant. No matter how you subdivide a surface (adding vertices, edges, and
            faces), the value of V - E + F stays the same. All five Platonic solids have
            Euler characteristic 2 because they are all homeomorphic to a sphere.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Genus Adjuster */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Genus Adjuster
        </h2>
        <p className="text-foreground/80 mb-4">
          Add or remove handles and watch the genus and Euler characteristic change together.
        </p>
        <GenusAdjuster />
        <DeepDive title="Genus Adjuster" accentColor="purple">
          <p>
            The genus is the number of &quot;holes&quot; or &quot;handles&quot; in a surface.
            Add or remove handles to see how the genus changes the surface&apos;s topology
            and Euler characteristic.
          </p>
          <p>
            <strong>Key insight:</strong> Every closed, orientable surface can be classified
            by its genus. The Classification of Surfaces Theorem states that any such
            surface is homeomorphic to a sphere with g handles attached. The genus
            completely determines the topology.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Surface Classifier */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Surface Classification
        </h2>
        <p className="text-foreground/80 mb-4">
          Answer the questions about closure, orientability, and Euler characteristic, and the
          classifier names the surface.
        </p>
        <SurfaceClassifier />
        <DeepDive title="Surface Classification" accentColor="purple">
          <p>
            The Classification of Surfaces Theorem states that every compact surface can be
            classified by just three properties: whether it is closed, whether it is
            orientable, and its Euler characteristic. Answer the questions below to classify
            a surface.
          </p>
          <p>
            <strong>Key insight:</strong> Every compact surface is homeomorphic to either
            a sphere with g handles (orientable) or a sphere with k cross-caps
            (non-orientable). These properties completely determine the surface up to
            homeomorphism.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Genus counts holes: a sphere has genus 0, a torus 1, and a pretzel 2.</li>
          <li>The Euler characteristic V - E + F is invariant; for closed orientable surfaces it equals 2 - 2g.</li>
          <li>Non-orientable surfaces like the Mobius strip have only one side.</li>
          <li>Closure, orientability, and Euler characteristic determine every compact surface.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
