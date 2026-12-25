import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ProofChecker } from '@/components/Fermat/Machine/ProofChecker';
import { StatementTester } from '@/components/Fermat/Machine/StatementTester';
import { TrustMap } from '@/components/Fermat/Machine/TrustMap';
import { AS_OF, LEAN_PROOFS } from '@/lib/fermat/history';
import { num } from '@/lib/fermat/text';

export const metadata: Metadata = {
  title: 'Checked by Machine | Fermat’s Last Theorem | MathAtlas',
  description: 'Feed steps to a small proof checker, change one word of the theorem and find a counterexample, and see what the proofs of Fermat’s Last Theorem on paper and in Lean depend on.',
};

const OUT = { className: LINK, target: '_blank', rel: 'noopener noreferrer' } as const;

export default function CheckedByMachinePage() {
  return (
    <FermatPageLayout slug="checked-by-machine">
      <PageHeader title="Checked by Machine" theme="emerald">
        <p>
          Fermat’s Last Theorem has probably attracted more wrong proofs than any other statement in mathematics. The proof of 1995 was read by referees and has been studied ever since, so nobody was waiting for a computer to settle the matter. Since 2026 a computer has checked a version of it as well, every step, down to the axioms.
        </p>
      </PageHeader>

      <Part
        title="A Checker You Can Argue With"
        intro="A proof checker does not judge whether a proof is interesting. It looks at one line at a time and asks whether a fixed rule allows it. Here is a small one. Edit the proof, break it, or prove the last example yourself."
        demo={<ProofChecker />}
        minHeight={1080}
      >
        <Prose>
          Finding a proof can take centuries. Checking one, if every step is spelled out, is mechanical. So the search can be left to anybody or anything, and only the checker needs to be trusted. In <strong>Lean</strong>, the system used for the proofs below, that part is called the kernel. Several independent
          programs can repeat its work. The word <code>sorry</code> comes from Lean, where it marks a step still to be proved, and a finished proof must not contain any.
        </Prose>
        <DeepDive title="The Wolfskehl prize and the wrong proofs" accentColor="emerald">
          <p>
            Paul Wolfskehl, a German doctor and mathematician, left 100,000 gold marks for a proof of the theorem. The Göttingen academy announced the prize on 27 June 1908 with a deadline a hundred years away. In the first year 621 attempts arrived, and they kept coming for decades. Each had to be read, and somewhere in each was the line at
            which a checker would have stopped.
          </p>
          <p>
            Inflation and a currency reform reduced the prize to about 75,000 Deutschmarks by the time Wiles received it, on 27 June 1997. See Klaus Barner, “Paul Wolfskehl and the Wolfskehl Prize”, <em>Notices of the AMS</em> 44 (1997).
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Is It the Right Theorem?"
        intro="A checker confirms that a proof proves its statement. It cannot know which statement you had in mind. Change the wording below and look at how little it takes to make the theorem false."
        demo={<StatementTester />}
        minHeight={620}
      >
        <Theorem accent="emerald" name="Fermat’s Last Theorem, as a formal statement">
          For all natural numbers n ≥ 3 and a, b, c: if a ≠ 0, b ≠ 0 and c ≠ 0, then aⁿ + bⁿ ≠ cⁿ.
        </Theorem>
        <Prose>
          For Fermat this check is easy, because the statement fits on a line and uses only whole numbers. For theorems whose statement needs pages of definitions, it is the hard part, and it still has to be done by people.
        </Prose>
      </Part>

      <Part
        title="What Rests on What"
        intro="Three routes now lead to the theorem. Each depends on something. Withdraw your trust from an item and see what is still standing."
        demo={<TrustMap />}
        minHeight={980}
      >
        <Prose>
          At Imperial College London, Kevin Buzzard has led a project since 2024 to write a proof in Lean, with the first aim of reducing the theorem to results known in the 1980s. In September 2026 Anthropic released a complete proof, written by its AI system Claude and building on Lean libraries that people had written, among them the work of
          that project. In December 2026 OpenAI released a proof of Beal’s conjecture, from which Fermat’s Last Theorem follows. Andrew Sutherland’s independent checks of{' '}
          <a href="https://math.mit.edu/~drew/flt/" {...OUT}>the first</a> and <a href="https://math.mit.edu/~drew/beal/" {...OUT}>the second</a> all passed.
        </Prose>
        <DeepDive title="What the machine proofs changed" accentColor="emerald">
          <p>
            For the truth of the theorem, very little: it was already a published and refereed theorem. Buzzard wrote on{' '}
            <a href="https://xenaproject.wordpress.com/2026/09/04/flt-anthropic-has-beaten-me-to-it/" {...OUT}>the project’s blog</a> that the September proof follows a known exposition and adds essentially nothing mathematically, and that the project continues, with a library that people can use and learn from as its goal.
          </p>
          <p>
            What changed is the cost of checking. The September proof has {num(LEAN_PROOFS[0].lines)} lines and the December one {num(LEAN_PROOFS[1].lines)}. Nobody reads such files from end to end, and nobody has to, as long as the statement is right and the checker is sound. In December 2026 Sutherland also opened{' '}
            <a href="https://andrewvsutherland2.github.io/FLTspeedrun/" {...OUT}>a contest for the shortest Lean proof</a>. Its tables change from day to day.
          </p>
          <p>
            Sutherland’s pages say that both checks were run with Claude Code, and Claude also helped to write this module. The files are public, so anyone can repeat the checks with other tools.
          </p>
          <p>
            For Beal’s conjecture the situation is different, because the Lean proof came first. It has been re-checked independently and is not yet refereed. The checks do not settle whether the formal statements match everything the papers claim. For the December proofs see{' '}
            <ModuleLink href="/abc-conjecture/where-it-stands">abc Conjecture: Where It Stands</ModuleLink>. All of this was read on {AS_OF}.
          </p>
        </DeepDive>
        <DeepDive title="Did Fermat have a proof?" accentColor="emerald">
          <p>
            Almost certainly not. Fermat wrote the note in the margin for private use, probably in the late 1630s, and never claimed the general theorem in any letter that survives. In later letters Fermat set other mathematicians the case of cubes and mentioned fourth powers, which would be odd for someone who could do every exponent.
          </p>
          <p>
            Fermat did have a complete proof for exponent 4, by infinite descent. A plausible guess is that the method seemed at first to work in general. Every known proof of the full theorem uses mathematics of the twentieth century. That does not show that a short proof is impossible, and no one has shown that.
          </p>
        </DeepDive>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A proof checker accepts a proof only if a fixed rule allows every single step.</li>
          <li>It confirms the proof of a statement. People must confirm that the statement is the intended one.</li>
          <li>Fermat’s Last Theorem has been a published, refereed theorem since 1995.</li>
          <li>Lean proofs followed in September and December 2026, and an independent check confirmed both.</li>
          <li>Fermat had a proof for fourth powers, and almost certainly none for the general case.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/proof-techniques">Proof Techniques</ModuleLink> for the rules of argument that a checker applies,{' '}
          <ModuleLink href="/proof-assistants">Proof Assistants</ModuleLink> for how the checking works, and{' '}
          <Link href="/fermats-last-theorem/wiles" className={LINK}>
            Wiles and the Modularity of Semistable Curves
          </Link>{' '}
          for the proof itself.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
