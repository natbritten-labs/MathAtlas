'use client';

import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DirectProofLogicChainDemo } from '@/components/ProofTechniques/DirectProof/DirectProofLogicChainDemo';
import { DirectProofStepThroughDemo } from '@/components/ProofTechniques/DirectProof/DirectProofStepThroughDemo';
import { DirectProofVsOtherMethodsDemo } from '@/components/ProofTechniques/DirectProof/DirectProofVsOtherMethodsDemo';

export default function DirectProofPage() {
  return (
    <ProofTechniquesPageLayout slug="direct-proof">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Direct Proof
        </h2>
        <p className="text-foreground/80">
          To prove &ldquo;if P then Q,&rdquo; assume P and reason forward, one justified step at
          a time, until Q drops out. Every other proof technique is built on this one.
        </p>
      </section>

      {/* Demo 1: Logic Chain */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Logic Chain Builder
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an example, then step through or auto-play the chain from hypothesis to
          conclusion. Notice what justifies each link.
        </p>
        <DirectProofLogicChainDemo />
        <DeepDive title="Direct Proof" accentColor="teal">
          <p>
            <strong>Direct proof</strong> is the most fundamental proof technique in mathematics.
            To prove an implication P &rarr; Q, you assume P is true and use logical reasoning
            to show that Q must follow. The standard pattern is: assume P, apply definitions,
            manipulate algebraically, and arrive at Q.
          </p>
          <p>
            Direct proof is the foundation upon which all other techniques are built.
            Contrapositive proves an equivalent statement directly, and contradiction
            is really a direct proof that &not;P leads to impossibility.
          </p>
          <p>
            <strong>Key insight:</strong> A direct proof is a chain P &rarr; A &rarr; B &rarr; ... &rarr; Q.
            Each step applies a definition, known theorem, or algebraic rule. The chain
            is only as strong as its weakest link.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Step-through Proof */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Step-Through Proof
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a statement and press Next Step to walk the proof line by line. Watch for the
          moment a definition turns words into algebra.
        </p>
        <DirectProofStepThroughDemo />
        <DeepDive title="Step-Through Proof" accentColor="teal">
          <p>
            <strong>Key insight:</strong> The critical move in most direct proofs is
            &quot;apply the definition.&quot; Translating &quot;n is even&quot; into
            &quot;n = 2k for some integer k&quot; gives you algebraic objects to manipulate.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Comparison with Other Methods */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Direct Proof vs Other Methods
        </h2>
        <p className="text-foreground/80 mb-4">
          Read each statement and choose the best technique: direct, contrapositive, or
          contradiction. Open the decision flowchart if you get stuck.
        </p>
        <DirectProofVsOtherMethodsDemo />
        <DeepDive title="Direct Proof vs Other Methods" accentColor="teal">
          <p>
            Compare how the same theorem can be proved by different techniques.
            Direct proof works best when the path from P to Q is straightforward.
          </p>
          <p>
            <strong>Key insight:</strong> Direct proof is the natural first choice when Q is a
            &quot;positive&quot; statement (something exists, is even, divides, etc.). When the
            direct path is blocked, that is your signal to try contrapositive or contradiction.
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
            <strong>Assume P, derive Q</strong> -- the simplest and most direct route to proving an implication
          </li>
          <li>
            <strong>Apply definitions</strong> -- translate English into algebra so you have objects to manipulate
          </li>
          <li>
            <strong>No gaps</strong> -- every step must be justified by a definition, theorem, or algebraic rule
          </li>
          <li>
            <strong>Foundation for everything</strong> -- contrapositive and contradiction are variations of direct proof in disguise
          </li>
        </ul>
      </section>
    </ProofTechniquesPageLayout>
  );
}
