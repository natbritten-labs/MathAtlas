import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { BuildThePlane } from '@/components/Combinatorics/Designs/BuildThePlane';
import { DifferenceClock } from '@/components/Combinatorics/Designs/DifferenceClock';
import { KirkmansWalk } from '@/components/Combinatorics/Designs/KirkmansWalk';
import { OneSharedSymbol } from '@/components/Combinatorics/Designs/OneSharedSymbol';

export default function DesignsAndFinitePlanesPage() {
  return (
    <CombinatoricsPageLayout slug="designs-and-finite-planes">
      <Opening title="Designs and Finite Planes">
        Choose groups from a set so that every pair of things ends up together exactly once. It sounds like a scheduling chore, and it is used for that. It also gives geometries with seven points, decks of cards in which any two match, and a puzzle about a week of walks that took over a
        century to understand in full.
      </Opening>

      <DemoSection title="A Geometry with Seven Points" try="Tap three points to draw a line through them. No two lines may share two points. Drag points to tidy up the picture." demo={<BuildThePlane />} minHeight={920}>
        <Result
          name="Kirkman, 1847"
          proof={
            <p>
              Why no other numbers work: look at one point. The lines through it pair up all the others, so n − 1 is even. And the n(n − 1)/2 pairs are used up three at a time, so n(n − 1) is a multiple of 6. Together these leave only remainders 1 and 3 on division by 6. That each such n
              does work takes a construction, which Thomas Kirkman gave.
            </p>
          }
        >
          Lines of three points can join every pair of n points exactly once if and only if n leaves remainder 1 or 3 on division by 6.
        </Result>
        <Prose>
          With seven points something extra happens: any two lines meet as well. Points and lines then play equal parts, and the picture is a projective plane, named after Gino Fano, who described it in 1892. In a projective plane of order q there are q<sup>2</sup> + q + 1 points, as many lines, and q + 1
          points on each line. The Fano plane has order 2.
        </Prose>
        <Drawer title="For which orders is there a plane?">
          <p>
            Arithmetic in a finite field gives a plane for every order that is a prime or a power of a prime: 2, 3, 4, 5, 7, 8, 9, 11 and so on. Nobody has found a plane of any other order, and nobody has shown that there is none. As of December 2026 the question is open.
          </p>
          <p>
            Richard Bruck and Herbert Ryser ruled out order 6 and infinitely many others in 1949. Order 10 passes their test. Clement Lam, Larry Thiel and Stanley Swiercz showed in 1989, with an enormous computer search, that there is no plane of order 10. A later search by other methods,
            published with certificates that can be checked, agrees. The smallest order still undecided is 12.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Marks on a Clock" try="Tap hours to mark them, and take hold of the inside of the clock to turn the copy. Try to get every bar to height one." demo={<DifferenceClock />} minHeight={980}>
        <Prose>
          Here is a way to make a whole plane from one line. Put marks on a clock so that the distances between them, counted forwards, are all different and leave none out. Turn the pattern by k hours. A mark lands on another mark exactly when two marks are k hours apart, and that happens once.
          So any two turned copies share one point.
        </Prose>
        <Prose>
          James Singer proved in 1938 that this works whenever there is a finite field to help: q + 1 marks on a clock with q<sup>2</sup> + q + 1 hours, for every prime power q.
        </Prose>
      </DemoSection>

      <DemoSection title="Any Two Cards Share One Symbol" try="Find the symbol that is on both cards. Then look at the whole deck and pick any two symbols." demo={<OneSharedSymbol />} minHeight={820}>
        <Prose>
          Turn the plane into a deck. Each point is a symbol and each line is a card, showing the symbols of the points on it. Two lines meet in one point, so two cards share one symbol, always. Two points lie on one line, so two symbols appear together on one card.
        </Prose>
        <Prose>
          With eight symbols on a card the same recipe gives 57 cards and 57 symbols, from the plane of order 7. With seven on a card one would want a plane of order 6, and there is none. Jacques Cottereau, a French lover of mathematics, first made a card game of this idea, with 31 cards and six insects on each. Denis Blanchot later turned it into the game now sold in many countries.
        </Prose>
      </DemoSection>

      <DemoSection title="Fifteen People, Seven Days" try="Drag one person onto another to swap their places. Try to clear every row marked in red." demo={<KirkmansWalk />} minHeight={1180}>
        <Prose>
          “Fifteen young ladies in a school walk out three abreast for seven days in succession: it is required to arrange them daily, so that no two shall walk twice abreast.” Kirkman set this puzzle in 1850 in a magazine called The Lady’s and Gentleman’s Diary. Now the rows of three have to
          join each pair once, and they also have to fall into days on which everybody walks.
        </Prose>
        <Prose>
          For fifteen people there are seven essentially different solutions. For which other numbers can it be done? For every number that leaves remainder 3 on division by 6, but a proof was published only in 1971, by Dwijendra Ray-Chaudhuri and Richard Wilson. Lu Jiaxi, a school teacher in
          Inner Mongolia, had found one some years earlier and could not get it printed.
        </Prose>
        <Drawer title="Do designs exist in general?">
          <p>
            One can ask for more: blocks of any size k, and every set of t things in exactly one block. Counting gives conditions on n, as it does for lines of three. In 2014 Peter Keevash announced a proof that for each k and t these conditions are enough once n is large, and the Annals of Mathematics accepted it in 2026. The proof builds most
            of the design at random and repairs the rest with algebra.
          </p>
          <p>
            Designs are at work wherever pairs need fair treatment. Agricultural trials use them to compare varieties on small plots, tournaments use them for fixtures, and <ModuleLink href="/error-correcting-codes">error-correcting codes</ModuleLink> are often designs seen from another side.
          </p>
        </Drawer>
      </DemoSection>

      <Closing
        points={[
          'Lines of three can join every pair of n points once exactly when n leaves remainder 1 or 3 on division by 6.',
          'In a projective plane any two points share a line and any two lines share a point.',
          'One set of marks on a clock, with every difference once, gives a whole plane by turning.',
          'Planes are known for prime power orders only, and whether there are others is open.',
        ]}
      >
        <LessonLink slug="latin-squares">Latin Squares</LessonLink>, which carry the same planes, <LessonLink slug="pigeonhole-and-extremes">Pigeonhole and Extremes</LessonLink>, and <ModuleLink href="/error-correcting-codes">Error-Correcting Codes</ModuleLink>.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
