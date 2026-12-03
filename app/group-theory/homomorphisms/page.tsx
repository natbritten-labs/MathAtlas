'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HomomorphismMapper } from '@/components/GroupTheory/Homomorphisms/HomomorphismMapper';
import { KernelVisualizer } from '@/components/GroupTheory/Homomorphisms/KernelVisualizer';
import { IsomorphismDetector } from '@/components/GroupTheory/Homomorphisms/IsomorphismDetector';

export default function HomomorphismsPage() {
  return (
    <GroupTheoryPageLayout slug="homomorphisms">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Homomorphisms
        </h2>
        <p className="text-foreground/80">
          Some maps between groups keep the multiplication intact. They show
          when two groups are secretly the same.
        </p>
      </section>

      {/* Demo 1: Mapper */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Homomorphism Mapper
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a map, such as Z6 -&gt; Z3. Elements of the source that land on
          the same target share a color.
        </p>
        <HomomorphismMapper />
        <DeepDive title="Homomorphisms" accentColor="teal">
          <p>
            A <strong>homomorphism</strong> is a function between groups that preserves the
            group operation: f(a * b) = f(a) * f(b). Homomorphisms are the &quot;legal&quot;
            maps between groups -- they respect structure. When a homomorphism is also a
            bijection, it is an <strong>isomorphism</strong>, meaning the two groups are
            structurally identical.
          </p>
        </DeepDive>
        <DeepDive title="Homomorphism Mapper" accentColor="teal">
          <p>
            See two groups side-by-side with the mapping shown by coloring. Elements in the
            source that map to the same target share the same color.
          </p>
          <p>
            <strong>Key insight:</strong> The map Z6 -&gt; Z3 sends each element to its
            remainder mod 3. This preserves addition: (a+b) mod 3 = (a mod 3 + b mod 3) mod 3.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Kernel */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Kernel
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a map and see which elements land on the identity. Together
          they form the kernel.
        </p>
        <KernelVisualizer />
        <DeepDive title="The Kernel" accentColor="teal">
          <p>
            The <strong>kernel</strong> of a homomorphism is the set of elements that map to
            the identity. It is always a normal subgroup -- and the First Isomorphism Theorem
            says G/ker(f) is isomorphic to the image.
          </p>
          <p>
            <strong>Key insight:</strong> The kernel measures how much information the
            homomorphism &quot;forgets.&quot; A trivial kernel (just the identity) means
            the map is injective. The entire group as kernel means everything maps to the identity.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Isomorphism */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Isomorphism Detector
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick two groups to see whether their tables match after relabeling.
          Try Z4 against V4: same size, yet not isomorphic.
        </p>
        <IsomorphismDetector />
        <DeepDive title="Isomorphism Detector" accentColor="teal">
          <p>
            Two groups are <strong>isomorphic</strong> if there exists a structure-preserving
            bijection between them. Select two groups and check if they have the same
            Cayley table structure.
          </p>
          <p>
            <strong>Key insight:</strong> Isomorphic groups are &quot;the same group in
            disguise.&quot; Z4 and V4 both have order 4, but they are NOT isomorphic:
            Z4 has an element of order 4, while every non-identity element of V4 has order 2.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Homomorphism</strong> -- f(ab) = f(a)f(b); preserves the group operation
          </li>
          <li>
            <strong>Kernel</strong> -- elements mapping to identity; always a normal subgroup
          </li>
          <li>
            <strong>First Isomorphism Theorem</strong> -- G/ker(f) is isomorphic to im(f)
          </li>
          <li>
            <strong>Isomorphism</strong> -- bijective homomorphism; groups are structurally identical
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
