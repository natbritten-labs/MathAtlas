'use client';

import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CoffeeCupMorph } from '@/components/Topology/CoffeeCupMorph';
import { HomeomorphismDemo } from '@/components/Topology/HomeomorphismDemo';
import { InvariantCalculator } from '@/components/Topology/InvariantCalculator';
import { RubberSheet } from '@/components/Topology/RubberSheet';

export default function TopologyBasicsPage() {
  return (
    <TopologyPageLayout slug="basics">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Welcome to Topology
        </h2>
        <p className="text-foreground/80">
          Imagine every shape is made of infinitely stretchy rubber: you may stretch, bend, and
          twist it, but never tear or glue. Topology studies what survives, which is why a
          coffee cup and a donut count as the same thing.
        </p>
      </section>

      {/* Demo 1: Coffee Cup Morph */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Classic: Coffee Cup to Donut
        </h2>
        <p className="text-foreground/80 mb-4">
          Press play and watch the coffee cup morph into a donut. The cup&apos;s handle becomes
          the donut&apos;s hole, and nothing is ever torn or glued.
        </p>
        <CoffeeCupMorph />
        <DeepDive title="The Classic: Coffee Cup to Donut" accentColor="purple">
          <p>
            Topology is the study of properties that remain unchanged under continuous
            deformations -- stretching, bending, and twisting, but <strong>not tearing or
            gluing</strong>. It is often called <strong>&quot;rubber sheet geometry&quot;</strong>
            because you can imagine shapes made of infinitely stretchy rubber.
          </p>
          <p>
            In topology, a coffee cup and a donut are the same thing. This might sound
            counterintuitive, but through this lesson you will discover why that statement
            makes perfect mathematical sense.
          </p>
          <p>
            This is topology&apos;s most famous demonstration. A coffee cup and a donut are
            homeomorphic -- they can be continuously deformed into each other without tearing
            or gluing. Watch as we smoothly transform one into the other.
          </p>
          <p>
            <strong>Key insight:</strong> Both shapes have exactly one hole (genus = 1),
            which is preserved during the transformation. The cup&apos;s handle creates the
            hole, which becomes the donut&apos;s central hole. This is why they are
            topologically equivalent.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Homeomorphism Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Homeomorphism Tester
        </h2>
        <p className="text-foreground/80 mb-4">
          Select two shapes and test whether they are homeomorphic. Compare their genus (number
          of holes): a sphere matches a cube, but never a donut.
        </p>
        <HomeomorphismDemo />
        <DeepDive title="Homeomorphism Tester" accentColor="purple">
          <p>
            Two shapes are <strong>homeomorphic</strong> if you can continuously deform one
            into the other without tearing or gluing. The key topological invariant is the
            genus (number of holes). Select two shapes and test whether they are homeomorphic.
          </p>
          <p>
            <strong>Key insight:</strong> Shapes with the same genus are always
            homeomorphic. A sphere and a cube are equivalent (both genus 0), and a coffee
            cup and donut are equivalent (both genus 1). You cannot turn a ball into a donut
            without making a hole.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Invariant Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Topological Invariants Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a surface to see its genus, Euler characteristic, orientability, and boundary
          components. If any one value differs, two surfaces cannot be the same.
        </p>
        <InvariantCalculator />
        <DeepDive title="Topological Invariants Calculator" accentColor="purple">
          <p>
            <strong>Topological invariants</strong> are properties that remain unchanged under
            homeomorphisms. Select a surface to calculate its genus, Euler characteristic,
            orientability, and boundary components.
          </p>
          <p>
            <strong>Key insight:</strong> If two surfaces have different values for any of
            these invariants, they cannot be homeomorphic. These properties are preserved
            under continuous deformations, making them perfect tools for distinguishing
            surfaces.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Rubber Sheet */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Rubber Sheet
        </h2>
        <p className="text-foreground/80 mb-4">
          Click and drag on the grid to stretch it. However hard you pull, the pink circle stays
          a closed loop with no holes.
        </p>
        <RubberSheet />
        <DeepDive title="The Rubber Sheet" accentColor="purple">
          <p>
            Topology is often called &quot;rubber sheet geometry.&quot; You can stretch, bend,
            and twist shapes, but you cannot tear or glue them. Click and drag on the grid
            to see continuous deformations in action.
          </p>
          <p>
            <strong>Key insight:</strong> No matter how much you deform the grid, the pink
            circle stays a circle topologically. Its fundamental properties -- like being
            a closed loop with no holes -- are preserved. This is the essence of topology.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A coffee cup can be continuously morphed into a donut without tearing or gluing.</li>
          <li>Shapes with the same genus (number of holes) are homeomorphic.</li>
          <li>Genus, Euler characteristic, and orientability never change under deformation.</li>
          <li>Topology allows stretching, bending, and twisting, but never tearing or gluing.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
