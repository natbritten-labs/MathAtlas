'use client';

import { RingsAndFieldsPageLayout } from '@/components/RingsAndFields/RingsAndFieldsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HomomorphismExplorerDemo } from '@/components/RingsAndFields/HomomorphismExplorerDemo';
import { KernelVisualizerDemo } from '@/components/RingsAndFields/KernelVisualizerDemo';
import { FirstIsomorphismDemo } from '@/components/RingsAndFields/FirstIsomorphismDemo';

export default function HomomorphismsPage() {
  return (
    <RingsAndFieldsPageLayout slug="homomorphisms">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Ring Homomorphisms
        </h2>
        <p className="text-foreground/80">
          Some maps between rings respect both addition and multiplication, but most do not. Find
          the ones that do, and see how they fold one ring onto another.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Homomorphism Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a source element to cycle its target and watch the verdict update. Most maps fail;
          press Canonical Projection to see one that works.
        </p>
        <HomomorphismExplorerDemo />
        <DeepDive title="Homomorphism Explorer" accentColor="emerald">
          <p>
            A <strong>ring homomorphism</strong> f: R &rarr; S is a function that preserves
            both operations: f(a + b) = f(a) + f(b) and f(ab) = f(a)f(b). The kernel
            ker(f) = {'{'}a &isin; R : f(a) = 0{'}'} is always an ideal of R, and the
            First Isomorphism Theorem says R/ker(f) &cong; im(f).
          </p>
          <p>
            Define a map between two rings element by element. The explorer checks in real time
            whether your map preserves addition and multiplication. Most random maps fail -- only
            very special maps are homomorphisms. Try the canonical projection and see that it
            always works.
          </p>
          <p>
            <strong>Key insight:</strong> A ring homomorphism is completely determined by
            where it sends the generators. For the projection Z/6Z &rarr; Z/3Z, sending
            1 to 1 forces every other value.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Kernel Is an Ideal
        </h2>
        <p className="text-foreground/80 mb-4">
          Click an element marked ker, then an element outside the kernel. Their product always
          lands back in the kernel.
        </p>
        <KernelVisualizerDemo />
        <DeepDive title="The Kernel Is an Ideal" accentColor="emerald">
          <p>
            The kernel of a ring homomorphism is not just a subring -- it is an ideal. This means
            it absorbs multiplication from the entire ring: if k &isin; ker(f) and r &isin; R,
            then rk &isin; ker(f). Verify this property interactively for the canonical projection.
          </p>
          <p>
            <strong>Key insight:</strong> The correspondence is exact: every ideal is the
            kernel of some homomorphism, and every kernel is an ideal. Ideals and kernels
            are two views of the same concept.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The First Isomorphism Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a homomorphism and match each coset of its kernel with an element of its image.
          They line up one to one.
        </p>
        <FirstIsomorphismDemo />
        <DeepDive title="The First Isomorphism Theorem" accentColor="emerald">
          <p>
            The <strong>First Isomorphism Theorem</strong> states that R/ker(f) &cong; im(f).
            The quotient by the kernel is isomorphic to the image. This is the most important
            structural result in ring theory -- it connects quotients, homomorphisms, and ideals
            into a single picture.
          </p>
          <p>
            <strong>Key insight:</strong> The First Isomorphism Theorem is universal: it
            holds for groups, rings, modules, and more. The pattern &quot;quotient by kernel
            equals image&quot; is the central organizing principle of abstract algebra.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Ring homomorphisms preserve both addition and multiplication.</li>
          <li>The kernel is always an ideal; every ideal is a kernel.</li>
          <li>R/ker(f) &cong; im(f) -- the First Isomorphism Theorem.</li>
          <li>This pattern unifies the theory of ideals, quotients, and homomorphisms.</li>
        </ul>
      </section>
    </RingsAndFieldsPageLayout>
  );
}
