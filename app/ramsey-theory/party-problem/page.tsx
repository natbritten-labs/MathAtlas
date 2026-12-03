'use client';

import Link from 'next/link';
import { RamseyTheoryPageLayout } from '@/components/RamseyTheory/RamseyTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { PartyPuzzle } from '@/components/RamseyTheory/PartyProblem/PartyPuzzle';
import { PigeonholeProof } from '@/components/RamseyTheory/PartyProblem/PigeonholeProof';
import { PentagonWitness } from '@/components/RamseyTheory/PartyProblem/PentagonWitness';
import { ExhaustiveProof } from '@/components/RamseyTheory/PartyProblem/ExhaustiveProof';

export default function PartyProblemPage() {
  return (
    <RamseyTheoryPageLayout slug="party-problem">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Six People and an Awkward Guarantee
        </h2>
        <p className="text-foreground/80">
          At any party of six, three guests are mutual friends or three are mutual
          strangers. No guest list escapes it &mdash; try to build one that does.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Try to Beat It
        </h2>
        <p className="text-foreground/80 mb-4">
          Click lines to flip them between red (friends) and blue (strangers) and try to
          leave no single-colour triangle. Switch to five people and it is easy; switch
          back to six and watch your best score stall above zero.
        </p>
        <PartyPuzzle vertices={6} />
        <DeepDive title="Try to Beat It" accentColor="rose">
          <p>
            Invite six people to a party. Any two of them either already know each
            other or they do not — there is no third option. Then no matter who
            you invite, and no matter how the acquaintances happen to fall,{' '}
            <strong>three of them will be mutual friends or three will be mutual
            strangers</strong>. You cannot choose a guest list that avoids it.
          </p>
          <p>
            With five people you can dodge it. With six you cannot, and that
            single step from five to six is the smallest instance of the theorem
            this whole module is about: past a certain size, structure stops being
            optional.
          </p>
          <p>
            Draw the six people as dots and every relationship as a line between
            them: red for friends, blue for strangers. Every pair gets a line, so
            there are fifteen in total. Your task is to colour all fifteen so that
            no triangle ends up in a single colour. Take a minute over it. The
            claim is not that it is difficult.
          </p>
          <p>
            <strong>Try it:</strong> Click any line to flip its colour. Switch
            to five people and the puzzle becomes solvable immediately — press{' '}
            <em>Show a solution</em> if you want to see one. Then switch back to
            six and watch the best you can manage stall above zero.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Why Six Is Enough
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the argument. Notice that nothing in it depends on which person you
          start with, or on friends rather than strangers.
        </p>
        <PigeonholeProof />
        <DeepDive title="Why Six Is Enough" accentColor="rose">
          <p>
            The reason is short enough to carry around in your head, and it turns
            on nothing more than the observation that five things sorted into two
            boxes must put three somewhere. That is the{' '}
            <strong>pigeonhole principle</strong>, and it does all the work.
          </p>
          <p>
            <strong>Try it:</strong> Step through the argument. Notice that
            nothing in it depends on <em>which</em> person you started with, or
            on friendship rather than strangership — which is exactly why no
            guest list can escape.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Five That Got Away
        </h2>
        <p className="text-foreground/80 mb-4">
          Look through the twelve colourings of five people that avoid a single-colour
          triangle. They are all the same picture with the labels moved around.
        </p>
        <PentagonWitness />
        <DeepDive title="The Five That Got Away" accentColor="rose">
          <p>
            If six always fails, five must sometimes succeed — otherwise the
            guarantee would start earlier. It does succeed, but only barely: out
            of 1,024 ways to colour the ten lines among five people, exactly twelve
            avoid a monochromatic triangle, and all twelve are the same picture
            with the labels moved around.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Checking Every Single One
        </h2>
        <p className="text-foreground/80 mb-4">
          Run both searches. Five people leaves twelve survivors; six leaves none, and the
          number that matters is the zero.
        </p>
        <ExhaustiveProof />
        <DeepDive title="Checking Every Single One" accentColor="rose">
          <p>
            For six people there are 2¹⁵ = 32,768 colourings, which is few enough
            to simply look at all of them. That is a real proof, not a sample: if
            none of the possibilities works, none of the possibilities works. It
            is also the last time in this module that brute force will be of any
            use whatsoever.
          </p>
          <p>
            <strong>Try it:</strong> Run both searches. The five-vertex case
            finds its twelve survivors; the six-vertex case finds nothing, and
            the number that matters is the zero.
          </p>
        </DeepDive>
        <DeepDive title="The Number Has a Name" accentColor="rose">
          <p>
            The smallest party that forces three mutual friends or three mutual
            strangers is written <strong>R(3,3)</strong>, and it equals 6. Ask for
            four mutual friends or four mutual strangers instead and the answer is{' '}
            <strong>R(4,4) = 18</strong>. Ask for five and nobody on Earth knows
            the answer — it is somewhere between 43 and 46, and that gap has
            resisted every computer ever pointed at it. The rest of this module is
            about how a question this easy to state gets that hard that fast, and
            what happened to it in{' '}
            <Link
              href="/ramsey-theory/machine-age"
              className="text-module hover:underline"
            >
              2023 and 2026
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-rose-50 to-orange-50 dark:from-rose-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Every party of six has three mutual friends or three mutual strangers.</li>
          <li>Five can escape: twelve colourings do, all a red pentagon around a blue pentagram.</li>
          <li>The proof is pigeonhole: one person&rsquo;s five relationships force three alike.</li>
          <li>R(3,3) = 6, R(4,4) = 18, and R(5,5) is still unknown.</li>
        </ul>
      </section>
    </RamseyTheoryPageLayout>
  );
}
