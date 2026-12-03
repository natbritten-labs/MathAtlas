'use client';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElectromagnetismPageLayout } from '@/components/Electromagnetism/ElectromagnetismPageLayout';
import { FourEquationsDemo } from '@/components/Electromagnetism/FourEquationsDemo';
import { DisplacementCurrentDemo } from '@/components/Electromagnetism/DisplacementCurrentDemo';
import { MaxwellSymmetryDemo } from '@/components/Electromagnetism/MaxwellSymmetryDemo';

export default function MaxwellEquationsPage() {
  return (
    <ElectromagnetismPageLayout slug="maxwell-equations">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Maxwell&apos;s Equations</h2>
        <p className="text-foreground/80 mb-4">Four equations hold all of classical electricity and magnetism. They say how charges make fields, how fields make each other, and why light exists.</p>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">The Four Equations</h2>
        <p className="text-foreground/80 mb-4">Click each equation to see what it says in pictures: charges source E, B has no sources, changing B makes E, and currents plus changing E make B.</p>
        <FourEquationsDemo />
        <DeepDive title="The Four Equations" accentColor="purple">
          <p><strong>Maxwell&apos;s four equations</strong> unify all of electricity and magnetism into a single elegant framework. They describe how charges create fields, how fields create each other, and predict the existence of electromagnetic waves traveling at the speed of light.</p>
          <p>Click each equation to see its visual interpretation. Together, they tell a complete story: charges source electric fields, there are no magnetic monopoles, changing B induces E, and currents plus changing E induce B.</p>
          <p><strong>Key insight:</strong> Maxwell&apos;s equations are among the most important equations in all of physics. They predicted electromagnetic waves 25 years before Hertz detected them experimentally.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">The Displacement Current</h2>
        <p className="text-foreground/80 mb-4">Watch the capacitor charge, and pause or reset as needed. No charge crosses the gap, yet the growing E-field there makes the same magnetic field as a real current.</p>
        <DisplacementCurrentDemo />
        <DeepDive title="The Displacement Current" accentColor="purple">
          <p>Maxwell&apos;s key insight: a changing electric field acts as a current (the <strong>displacement current</strong>). In a charging capacitor, no actual charge crosses the gap, but the growing E-field produces the same magnetic effect as a real current. This term completes Ampere&apos;s law and enables electromagnetic waves.</p>
          <p><strong>Key insight:</strong> Without the displacement current, Ampere&apos;s law would be inconsistent (the circulation of B would depend on which surface you use). Maxwell&apos;s correction restored consistency and predicted light.</p>
        </DeepDive>
      </section>
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">Maxwell&apos;s Symmetry</h2>
        <p className="text-foreground/80 mb-4">Watch E and B take turns: each changing field creates the other, and the pair travels off together at the speed of light.</p>
        <MaxwellSymmetryDemo />
        <DeepDive title="Maxwell&apos;s Symmetry" accentColor="purple">
          <p>Faraday: changing B creates E. Ampere-Maxwell: changing E creates B. This mutual induction forms a self-sustaining oscillation that propagates through space at c = 1/&radic;(&mu;&#x2080;&epsilon;&#x2080;). This is light.</p>
          <p><strong>Key insight:</strong> The speed of light emerges from the coupling constants of electricity (&epsilon;&#x2080;) and magnetism (&mu;&#x2080;). Maxwell realized that light is an electromagnetic wave — one of the greatest unifications in physics.</p>
        </DeepDive>
      </section>
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Key Takeaways</h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Maxwell&apos;s four equations completely describe classical electromagnetism.</li>
          <li>The displacement current (&epsilon;&#x2080; &part;E/&part;t) completes Ampere&apos;s law.</li>
          <li>Mutual induction of E and B propagates as electromagnetic waves at c.</li>
        </ul>
      </section>
    </ElectromagnetismPageLayout>
  );
}
