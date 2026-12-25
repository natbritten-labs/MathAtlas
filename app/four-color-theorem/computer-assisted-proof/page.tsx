'use client';

import { ModuleLink } from '@/components/shared/ModuleLink';
import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { ProofStrategyOverview } from '@/components/FourColorTheorem/ComputerAssistedProof/ProofStrategyOverview';
import { ConfigurationChecker } from '@/components/FourColorTheorem/ComputerAssistedProof/ConfigurationChecker';
import { FormalVerificationTimeline } from '@/components/FourColorTheorem/ComputerAssistedProof/FormalVerificationTimeline';
import { DeepDive } from '@/components/shared/DeepDive';

export default function ComputerAssistedProofPage() {
  return (
    <FourColorTheoremPageLayout slug="computer-assisted-proof">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Computer-Assisted Proof
        </h2>
        <p className="text-foreground/80">
          In 1976 a computer helped prove the four color theorem, and mathematicians
          argued over whether that counted as a proof at all.
        </p>
      </section>

      {/* Demo 1: The Proof Strategy */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Proof Strategy
        </h2>
        <p className="text-foreground/80 mb-4">
          Click each node in the flowchart, or press Walk Through All, to follow the
          argument from a smallest possible counterexample to a contradiction.
        </p>
        <ProofStrategyOverview />
        <DeepDive title="The Proof Strategy" accentColor="blue">
          <p>
            In 1976 Kenneth Appel and Wolfgang Haken announced they had proved the four
            color theorem -- with the help of a computer. The mathematical community was
            stunned: it was the first major theorem whose proof relied essentially on
            computation. No human could check the entire argument by hand, and many
            mathematicians questioned whether it was truly a &quot;proof&quot; at all.
          </p>
          <p>
            Half a century later, the proof has been independently verified three times
            with increasing rigor. The debate it sparked about the nature of proof
            continues to shape how mathematicians think about certainty, computation,
            and understanding.
          </p>
          <p>
            The proof works by contradiction. Assume a minimal counterexample exists --
            the smallest planar graph that cannot be 4-colored.
          </p>
          <p>
            <strong>Key insight:</strong> The proof works by contradiction. Assume a
            minimal counterexample exists. By discharging, it must contain one of 1,936
            configurations. But each one is reducible (verified by computer), so the
            counterexample can be made smaller -- contradicting minimality.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: What the Computer Checked */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          What the Computer Checked
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a configuration and press Start Verification to watch every coloring of the
          outer ring get tested against the inside. Change the speed to see how fast the
          cases pile up.
        </p>
        <ConfigurationChecker />
        <DeepDive title="What the Computer Checked" accentColor="blue">
          <p>
            <strong>Key insight:</strong> For each of the 1,936 configurations, the
            computer verified that every possible coloring of the surrounding ring
            extends to the interior. This is a finite but enormous case analysis -- far
            beyond what any human could check by hand.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Three Generations of Proof */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Three Generations of Proof
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between the three proofs to compare their configurations, methods, and
          trust levels. Open the discussion at the bottom to weigh both sides of the
          debate.
        </p>
        <FormalVerificationTimeline />
        <DeepDive title="Three Generations of Proof" accentColor="blue">
          <p>
            The four color theorem has been proved three times, each with greater rigor
            and transparency. Compare the approaches below, from the controversial 1976
            original to the formally verified 2005 formalization in the Coq proof
            assistant.
          </p>
          <p>
            <strong>Key insight:</strong> The proof has been independently verified
            three times with increasing rigor. Gonthier&apos;s 2005 Coq formalization
            reduced the trust assumption to the correctness of the Coq kernel -- a much
            smaller and well-tested piece of software.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Proof by contradiction:</strong> an unavoidable set whose members
            are all reducible
          </li>
          <li>
            <strong>A computer checked 1,936 configurations,</strong> each with
            thousands of ring colorings
          </li>
          <li>
            <strong>It was controversial:</strong> the first major theorem to rely
            essentially on a computer
          </li>
          <li>
            <strong>Verified three times</strong> -- 1976, 1997, and 2005
          </li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink> for what a kernel is and how far to trust one.
        </p>
      </section>
    </FourColorTheoremPageLayout>
  );
}
