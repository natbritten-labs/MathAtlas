'use client';

import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { BasicPigeonholeDemo } from '@/components/ProofTechniques/PigeonholePrinciple/BasicPigeonholeDemo';
import { GeneralizedPigeonholeDemo } from '@/components/ProofTechniques/PigeonholePrinciple/GeneralizedPigeonholeDemo';
import { ApplicationExplorer } from '@/components/ProofTechniques/PigeonholePrinciple/ApplicationExplorer';

export default function PigeonholePrinciplePage() {
  return (
    <ProofTechniquesPageLayout slug="pigeonhole-principle">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Pigeonhole Principle
        </h2>
        <p className="text-foreground/80">
          Put more pigeons than holes and some hole has to hold two. It sounds too simple to
          matter, yet it settles problems that look impossible.
        </p>
      </section>

      {/* Demo 1: Basic Pigeonhole */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Basic Pigeonhole
        </h2>
        <p className="text-foreground/80 mb-4">
          Drag the pigeons into the holes and try to avoid doubling up. Use the sliders to
          change the counts; with more pigeons than holes, you can&rsquo;t.
        </p>
        <BasicPigeonholeDemo />
        <DeepDive title="The Pigeonhole Principle" accentColor="teal">
          <p>
            The <strong>Pigeonhole Principle</strong> is one of the simplest yet most powerful
            proof techniques in mathematics. If you have more pigeons than pigeonholes, at
            least one hole must contain multiple pigeons. Despite its simplicity, this
            principle underlies surprising results in combinatorics, number theory, and
            computer science.
          </p>
          <p>
            The key to applying the principle is correctly identifying what the
            &quot;pigeons&quot; and &quot;holes&quot; represent in your problem. Once you find
            the right formulation, many &quot;impossible&quot; sounding problems become trivial.
          </p>
          <p>
            <strong>Key insight:</strong> The Pigeonhole Principle proves existence without
            construction. We know a hole with 2+ pigeons must exist, but we cannot predict
            which one it will be.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Generalized Pigeonhole */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Generalized Pigeonhole
        </h2>
        <p className="text-foreground/80 mb-4">
          Adjust the number of objects and containers, then run the animation and watch the
          guaranteed minimum per container.
        </p>
        <GeneralizedPigeonholeDemo />
        <DeepDive title="Generalized Pigeonhole" accentColor="teal">
          <p>
            The extended principle: if kn+1 objects are distributed among n containers,
            at least one container holds k+1 or more objects. Adjust the parameters and see
            the guaranteed minimum per container.
          </p>
          <p>
            <strong>Key insight:</strong> The generalized form is proved by contradiction.
            If every container held at most k objects, the total would be at most kn, which
            is less than kn+1. So at least one container must hold k+1.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Applications */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Classic Applications
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a problem, name the pigeons and the holes, and check your answers before
          revealing the solution.
        </p>
        <ApplicationExplorer />
        <DeepDive title="Classic Applications" accentColor="teal">
          <p>
            <strong>Key insight:</strong> The creative step is choosing what counts as a
            &quot;pigeon&quot; and what counts as a &quot;hole.&quot; The same problem can
            often be solved by different pigeonhole formulations.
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
            <strong>Basic form</strong> -- n+1 objects in n containers guarantees a container with 2+
          </li>
          <li>
            <strong>Generalized form</strong> -- kn+1 objects in n containers guarantees a container with k+1
          </li>
          <li>
            <strong>Existence without construction</strong> -- we know a collision exists but not which one
          </li>
          <li>
            <strong>The art is the formulation</strong> -- correctly identifying pigeons and holes is the creative step
          </li>
        </ul>
      </section>
    </ProofTechniquesPageLayout>
  );
}
