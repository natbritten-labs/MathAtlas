import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { FermatPageLayout } from '@/components/Fermat/FermatPageLayout';
import { LINK, Part, Prose } from '@/components/Fermat/shared/Part';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { SwitchPath } from '@/components/Fermat/Wiles/SwitchPath';
import { LiftingLadder } from '@/components/Fermat/Wiles/LiftingLadder';
import { ChainBreaker } from '@/components/Fermat/Wiles/ChainBreaker';

export const metadata: Metadata = {
  title: 'Wiles and the Modularity of Semistable Curves | Fermat’s Last Theorem | MathAtlas',
  description: 'Run the 3–5 switch on real elliptic curves, climb the powers of 3, and remove links from the finished argument of 1995 to see what each one holds up.',
};

export default function WilesPage() {
  return (
    <FermatPageLayout slug="wiles">
      <PageHeader title="Wiles and the Modularity of Semistable Curves" theme="emerald">
        <p>
          In the summer of 1986 Andrew Wiles heard that Kenneth Ribet had tied Fermat’s Last Theorem to the modularity of elliptic curves, and began to work on modularity, almost entirely in secret. The work took more than eight years. For most of
          the last one it was known to contain a gap. The result covers every semistable elliptic curve, and that was enough.
        </p>
      </PageHeader>

      <Part
        title="Get a Foothold at 3"
        intro="Wiles did not match a curve with a modular form in one go. The first step matches them modulo 3 only. For some curves 3 is no use, and then the proof goes round by 5. Choose a curve and see which door it takes."
        demo={<SwitchPath />}
        minHeight={920}
      >
        <Theorem accent="emerald" name="Wiles; Taylor and Wiles, 1995">
          Every semistable elliptic curve over the rational numbers is modular.
        </Theorem>
        <DeepDive title="How the 3–5 switch works" accentColor="emerald">
          <p>
            The 3-torsion of a curve is a grid of nine points, and its symmetries form a small group. Robert Langlands and Jerrold Tunnell had shown, around 1980, that a representation of this size comes from a modular form. So if the
            3-torsion is irreducible, the curve is modular at least modulo 3. Nothing like this was known for the prime 5, whose group of symmetries is too complicated.
          </p>
          <p>
            Suppose the 3-torsion of E is reducible but the 5-torsion is not. The curves with the same 5-torsion as E form a family with one free parameter, and it contains infinitely many curves over the rationals. Wiles picks one of them, E′, that is semistable and
            has irreducible 3-torsion. E′ is modular by way of 3. Its 5-torsion is therefore modular, and that is also the 5-torsion of E. Now E has a foothold at 5.
          </p>
          <p>
            Could both fail? Curves with a line at 3 and a line at 5 correspond to rational points on the modular curve X₀(15). It has eight. Four are cusps, which are not curves at all, and the other four give curves
            of conductor 50 and their twists. None of them is semistable.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="Climb the Powers of 3"
        intro="A match modulo 3 is weak: different curves can share it. A match modulo 9 is stronger, then 27, then 81. Move up and watch which curves can still be mistaken for the target."
        demo={<LiftingLadder />}
        minHeight={840}
      >
        <Theorem accent="emerald" name="modularity lifting, in the form needed here">
          Let E be a semistable elliptic curve over the rationals and p = 3 or 5. If the p-torsion of E is irreducible and comes from a modular form, then E itself is modular.
        </Theorem>
        <Prose>
          The proof compares two rings. One, called R, describes every way of lifting the p-torsion that satisfies the right local conditions. The other, T, describes the lifts that come from modular forms. There is a natural map from R onto T, and the
          task is to show that nothing is lost. Wiles reduced <strong>R = T</strong> to an inequality between two numbers: the size of a Selmer group must not exceed the size of a certain quotient of T.
        </Prose>
        <DeepDive title="The gap and the repair" accentColor="emerald">
          <p>
            Wiles announced the result in the last of three lectures at the Isaac Newton Institute in Cambridge, on 23 June 1993. The manuscript went to a group of referees. One of them, Nicholas Katz, kept asking about a point in the chapter that bounded the Selmer
            group, and by the autumn it was clear that the construction used there, an Euler system, did not do what was needed.
          </p>
          <p>
            On 4 December 1993 Wiles said publicly that the calculation was not complete. From January 1994 Richard Taylor, a former student, joined the work. On 19 September 1994, while examining exactly why the Euler system failed, Wiles saw that an approach set aside three
            years earlier would succeed, and that the failure of one explained the success of the other.
          </p>
          <p>
            The repair shows that a certain ring built from modular forms is a complete intersection, by adding auxiliary primes to the level and passing to a limit. It fills a joint paper by Taylor and Wiles. Both papers were submitted in October 1994 and appeared in the{' '}
            <em>Annals of Mathematics</em> in May 1995. The flawed step is not used in the published proof.
          </p>
        </DeepDive>
      </Part>

      <Part
        title="The Whole Argument"
        intro="Here are all the pieces together. Every violet card is a theorem with its own long proof. Take one away and see which conclusions no longer follow."
        demo={<ChainBreaker />}
        minHeight={1150}
      >
        <TheoremProof
          accent="emerald"
          name="Fermat’s Last Theorem"
          statement={<>If n ≥ 3, no positive whole numbers a, b, c satisfy aⁿ + bⁿ = cⁿ.</>}
        >
          <p>
            It is enough to treat n = 4, n = 3 and prime n = p ≥ 5. Fermat proved the first and Euler the second. For p ≥ 5 a solution without common factors gives a semistable Frey curve. By Wiles, and Taylor and Wiles, it is modular. By Mazur its p-torsion is irreducible, so Ribet’s theorem gives a cusp form of weight 2 and
            level 2. There is no such form. So there is no solution.
          </p>
        </TheoremProof>
        <Prose>
          The restriction to semistable curves was removed by 2001. Brian Conrad, Fred Diamond and Richard Taylor extended the method, and with Christophe Breuil they proved that <strong>every</strong> elliptic curve over the rationals is modular. Fermat’s Last Theorem does not need
          this larger result. The lifting method has since become a standard tool. For what else it has proved, see{' '}
          <ModuleLink href="/langlands-program/modularity">The Langlands Program: Modularity</ModuleLink>.
        </Prose>
      </Part>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Wiles proved modularity for semistable elliptic curves. By Ribet’s theorem that implies Fermat’s Last Theorem.</li>
          <li>The proof starts from a match modulo 3, known from work of Langlands and Tunnell, or passes through 5 when the 3-torsion is reducible.</li>
          <li>A lifting theorem turns a match modulo 3 into a match modulo every power of 3, and so into equality.</li>
          <li>The argument announced in June 1993 had a gap. Wiles and Taylor found another way in September 1994, and both papers appeared in 1995.</li>
          <li>All elliptic curves over the rationals were shown to be modular in 2001.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/fermats-last-theorem/the-frey-curve" className={LINK}>
            The Frey Curve
          </Link>{' '}
          for the step from modularity to Fermat, and{' '}
          <Link href="/fermats-last-theorem/checked-by-machine" className={LINK}>
            Checked by Machine
          </Link>{' '}
          for the same proof written out for a computer.
        </p>
      </SummaryCard>
    </FermatPageLayout>
  );
}
