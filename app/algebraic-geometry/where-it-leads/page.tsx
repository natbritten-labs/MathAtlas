import React from 'react';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/AlgebraicGeometry/shared/DemoSection';
import { FatPoints } from '@/components/AlgebraicGeometry/Onwards/FatPoints';
import { MapsWithNoInverse } from '@/components/AlgebraicGeometry/Onwards/MapsWithNoInverse';
import { SimplifyASurface } from '@/components/AlgebraicGeometry/Onwards/SimplifyASurface';

const LEAN = 'Lean proof, re-checked independently, not yet refereed';
const Away = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-module hover:underline">{children}</a>
);
const STATUS: { question: string; status: string; say: React.ReactNode }[] = [
  {
    question: 'Can every singular variety be made smooth, over fields like the complex numbers?',
    status: 'Proved',
    say: 'Heisuke Hironaka, 1964, in every dimension and characteristic zero.',
  },
  {
    question: 'And over perfect fields of characteristic p, such as finite fields?',
    status: LEAN,
    say: (
      <>
        Up to dimension three this was proved by Shreeram Abhyankar, and then in full by Vincent Cossart and Olivier Piltant (2008, 2009 and 2019). For every dimension, a computer-checked proof of about 4.5 million lines, by unnamed authors, was <Away href="https://www.math.ias.edu/~bhatt/resolutions">made public by Bhargav Bhatt and János Kollár</Away> on 6 December 2026. Riccardo Brasca built it again and deduced from it a statement of the theorem that had been written independently. An analogous claim over the whole numbers comes with it. We found no version written for people to read.
      </>
    ),
  },
  {
    question: 'Nagata’s conjecture on curves through ten or more very general points, over the complex numbers',
    status: LEAN,
    say: (
      <>
        Nagata proved it in 1959 when the number of points is a square. OpenAI released a proof of the general case with Lean code in October 2026. MathVet, an independent reviewer, ran the code again, and <Away href="https://arxiv.org/abs/2612.02169">Thomas Eckl</Away> compared the formal statement with the conjecture and wrote out the argument in full.
      </>
    ),
  },
  {
    question: 'The exact number of curves through general fat points (Segre, Harbourne, Gimigliano, Hirschowitz)',
    status: 'Open',
    say: 'It says that the only exceptions come from repeated curves with number −1. It is known for nine points or fewer, and for ten or more when all multiplicities are small.',
  },
  {
    question: 'The Jacobian conjecture in three or more dimensions',
    status: 'Settled: false',
    say: 'Levent Alpöge announced a counterexample in July 2026, credited to the language model Claude Fable 5. No trust is needed, because the check takes a few lines of algebra. The demo above does it.',
  },
  { question: 'The Jacobian conjecture in the plane', status: 'Open', say: 'The question goes back to Ott-Heinrich Keller in 1939. The counterexample in space does not decide it.' },
  {
    question: 'Can surfaces be simplified in higher dimensions too?',
    status: 'Partly proved; the rest claimed',
    say: (
      <>
        In 2010 Caucher Birkar, Paolo Cascini, Christopher Hacon and James McKernan proved that the minimal model program reaches an end for varieties of general type over the complex numbers. In dimension four and above the rest, with the abundance conjecture, was open until this year. Two preprints now claim it over the complex numbers: one released by OpenAI in September 2026, and a <Away href="https://arxiv.org/abs/2612.25116">short proof</Away> by Hu, Ji and Liu of 15 December. Neither has been refereed, and we found no machine-checked version.
      </>
    ),
  },
  {
    question: 'Is a very general cubic hypersurface in five-dimensional space impossible to parametrise?',
    status: 'Claimed',
    say: (
      <>
        Such a cubic has four complex dimensions. Ludmil Katzarkov, Maxim Kontsevich, Tony Pantev and Tony Yue Yu gave a <Away href="https://arxiv.org/abs/2508.05105">proof in a preprint</Away> of August 2025. We found no refereed version.
      </>
    ),
  },
];

export default function WhereItLeadsPage() {
  return (
    <AlgebraicGeometryPageLayout slug="where-it-leads">
      <PageHeader title="Where It Leads" theme="violet">
        <p>
          Simple questions about curves and surfaces stay open for decades, and some of them have moved very fast of late. Three of those questions can be played with here. After them comes a dated list of what has been proved, what has only been claimed, and what is open.
        </p>
      </PageHeader>

      <DemoSection title="Curves Through Fat Points" try="Start with “Five double points”, where the count says there is no curve." demo={<FatPoints />} minHeight={1000}>
        <Prose>
          Ask a curve of degree d to pass m times through each of r points. Each point costs m(m + 1)/2 conditions, and the curve has (d + 1)(d + 2)/2 coefficients to spend. Subtracting gives the number of curves you would expect. The demo finds the true number by solving the equations modulo a large prime.
        </Prose>
        <Formula>Nagata: for r ≥ 10 very general points, a curve that passes m times through each has degree d &gt; m√r</Formula>
        <Prose>
          Masayoshi Nagata needed this in 1959 to answer a question of David Hilbert’s about invariants. For nine points or fewer it is false in the obvious way, since a cubic passes through any nine points and 3 is not greater than √9. The change at ten is real: up to nine, a surface made by blowing up the points has room to spare, and from ten on it has not.
        </Prose>
      </DemoSection>

      <DemoSection title="Maps That Never Fold" try="Carry the grid along, then switch to the map of space and look for the three points." demo={<MapsWithNoInverse />} minHeight={900}>
        <Prose>
          The Jacobian determinant of a map measures how much it stretches area or volume near a point. If the map has an inverse made of polynomials, the determinant must be a number other than zero, the same everywhere. Keller asked in 1939 whether the reverse holds. For complex numbers, in every dimension, many people tried to prove it, and many proofs turned out to be wrong.
        </Prose>
        <Prose>
          In three dimensions the answer is no. The example has degree seven, and once you have it in front of you, a patient reader can check it by hand. Adding unchanged coordinates gives an example in every higher dimension.
        </Prose>
      </DemoSection>

      <DemoSection title="Simplify a Surface" try="Shrink green edges until none is left. Can you start at the plane and end somewhere else?" demo={<SimplifyASurface />} minHeight={1000}>
        <Prose>
          Blowing up makes a surface more complicated without changing much. So it is natural to run the process backwards, and ask for the simplest surface in each family. The polygons stand for <strong>toric</strong> surfaces, whose geometry is written in whole numbers. Each edge is a curve on the surface, and each corner is a point where two of them cross. See <ModuleLink href="/beautiful-varieties/polygons-are-spaces">Polygons Are Spaces</ModuleLink>.
        </Prose>
        <TheoremProof kind="Theorem" name="Castelnuovo’s contraction criterion" statement="On a smooth projective surface over the complex numbers, a curve can be shrunk to a smooth point exactly when it is a copy of the projective line that meets itself −1 times." accent="violet">
          <p>One direction can be seen in the demo. Cut a corner between edges with arrows a and b, and the new edge has arrow a + b. The number n on an edge is defined by</p>
          <Formula>(arrow before) + (arrow after) = −n · (its own arrow)</Formula>
          <p>so the new edge has n = −1. The other direction, that every such curve comes from a blow-up, is the hard one. Guido Castelnuovo proved it around 1900.</p>
        </TheoremProof>
        <DeepDive title="The minimal model program" accentColor="violet">
          <p>
            Each time a curve is shrunk, the surface loses one independent curve class, so the process must end. For surfaces the possible ends were understood by Castelnuovo and Federigo Enriques. In three dimensions, shrinking can create singular points that will not go away. Shigefumi Mori found how to go on, by replacing certain curves with others, a step called a flip, and received the Fields Medal in 1990.
          </p>
          <p>
            In higher dimensions a large part of the program was completed in 2010, and proofs of the rest have been claimed in 2026. The list at the end of this page keeps the two apart. The settled part has changed the subject: Caucher Birkar received a Fields Medal in 2018 for work that grew out of it.
          </p>
        </DeepDive>
      </DemoSection>

      <section className="space-y-4">
        <SectionHeader title="Where Things Stand" theme="violet" description={<p>Checked on 25 December 2026. “Proved” means a published, refereed proof. A machine-checked proof that has not been refereed is marked as such.</p>} />
        <div className="space-y-3">
          {STATUS.map((s) => (
            <div key={s.question} className="rounded-xl border bg-card p-4 text-sm">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <h3 className="font-semibold">{s.question}</h3>
                <span className="shrink-0 self-start rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-medium sm:max-w-56">{s.status}</span>
              </div>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.say}</p>
            </div>
          ))}
        </div>
        <Prose>
          The most famous open question of the subject has a module of its own, <ModuleLink href="/hodge-conjecture">Hodge Conjecture</ModuleLink>.
        </Prose>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Counting coefficients predicts how many curves meet a set of conditions, and the exceptions have geometric reasons.</li>
          <li>A polynomial map of space can stretch volume evenly everywhere and still send three points to one. In the plane the question is open.</li>
          <li>Every smooth projective surface over the complex numbers can be simplified, by shrinking curves with number −1, until none is left.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <ModuleLink href="/schemes">Schemes</ModuleLink>, the language in which most of this is now written, and <LessonLink slug="singularities-blowups">Singularities and Blow-ups</LessonLink>.
        </p>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
