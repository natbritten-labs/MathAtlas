import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SchanuelsConjecturePageLayout } from '@/components/SchanuelsConjecture/SchanuelsConjecturePageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/SchanuelsConjecture/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ImplicationMap } from '@/components/SchanuelsConjecture/Standing/ImplicationMap';
import { StatusBoard } from '@/components/SchanuelsConjecture/Standing/StatusBoard';
import { WhatTheCheckCovers } from '@/components/SchanuelsConjecture/Standing/WhatTheCheckCovers';
import { AS_OF_TEXT } from '@/lib/schanuel/status';

export const metadata: Metadata = {
  title: 'Where It Stands | Schanuel’s Conjecture | MathAtlas',
  description: 'Schanuel’s conjecture has a Lean proof from December 2026, re-checked independently but not yet refereed. See what is proved, what the check covers and what is still open.',
};

export default function WhereItStandsPage() {
  return (
    <SchanuelsConjecturePageLayout slug="where-it-stands">
      <Opening title="Where It Stands">
        For sixty years Schanuel’s conjecture was a wish. In December 2026 OpenAI released a proof that a computer can check. Here is what is known, what follows, and what the check can and cannot promise.
      </Opening>

      <Fact kind="Status" name={AS_OF_TEXT}>
        Schanuel’s conjecture has a Lean proof, re-checked independently, not yet refereed.
      </Fact>

      <Part
        title="A Board through Time"
        intro={<>Move the slider and watch the claims change place. Press any of them to see who settled it, and how firmly.</>}
        demo={<StatusBoard />}
        minHeight={1000}
      />

      <Part
        title="What Would Follow"
        intro={<>One statement can carry many others. Press one and suppose that it is true, or that it is false.</>}
        demo={<ImplicationMap />}
        minHeight={860}
      >
        <Prose>
          Statements high on this map are strong, and so they are easy to attack: a single false consequence would bring them down. In sixty years nobody found one for Schanuel’s conjecture. That was a good reason to believe it, but it was never a proof.
        </Prose>
      </Part>

      <Part
        title="What the Check Covers"
        intro={<>A Lean proof has been re-run by Andrew Sutherland of MIT, who took no part in writing it. Suppose something is still wrong. What would break?</>}
        demo={<WhatTheCheckCovers />}
        minHeight={900}
      >
        <Drawer title="What was run, and what is left for people">
          <p>The Lean proof of the main statement, together with everything it imports from the same project, is about 1.4 million lines long. It rests only on the three standard axioms of Lean’s mathematics library. Sutherland exported the proof and gave it to several checking programs. All of them accepted it.</p>
          <p>One extra test did not finish. Lean’s own kernel was asked to replay the whole build in a single process, and it ran out of memory after a day without rejecting anything. The same replay with another checker, lean4lean, passed.</p>
          <p>A computer can’t say whether a sentence in Lean means what mathematicians mean by the conjecture. For the main statement that is a short thing to read, and the text matches one that another team had written. It also can’t say whether the new ideas are clear, or how they fit with older work. Referees and readers do that, and it takes time.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Hermite, Lindemann, Gelfond, Schneider, Baker, Ax and Nesterenko have settled special cases or relatives of the conjecture. Those proofs are accepted.</>,
          <>The full conjecture has a Lean proof, re-checked independently, not yet refereed. The same is true of the statement that <i>e</i> and π are free of each other.</>,
          <>That real equations with exponentials can be decided is deduced on paper. It is not one of the Lean statements.</>,
          <>The general period conjecture and Zilber’s guess about ℂ ask for more, and they are still open.</>,
        ]}
      >
        <Link href="/great-problems#schanuel-conjecture" className={LINK}>Great Problems</Link> for the status of other famous questions, and <ModuleLink href="/skolem-problem/skolem-meets-schanuel">Skolem Meets Schanuel</ModuleLink> for a use of the conjecture in computing.
      </Closing>
    </SchanuelsConjecturePageLayout>
  );
}
