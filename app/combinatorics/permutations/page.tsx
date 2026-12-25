import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { CycleDecompositionDemo } from '@/components/Combinatorics/Permutations/CycleDecompositionDemo';
import { RiffleShuffle } from '@/components/Combinatorics/Permutations/RiffleShuffle';
import { RingTheChanges } from '@/components/Combinatorics/Permutations/RingTheChanges';

export default function PermutationsPage() {
  return (
    <CombinatoricsPageLayout slug="permutations">
      <Opening title="Permutations">
        A permutation puts things in order, or takes one order to another. There are n! = n × (n − 1) × … × 1 of them, which is soon beyond listing: a deck of 52 cards has more orders than there are atoms in the Earth. What can be known about such a crowd?
      </Opening>

      <DemoSection title="Every Permutation Is a Set of Loops" try="Drag the lower end of a wire onto another, and watch the loops join and split. Then carry it out until every token is home." demo={<CycleDecompositionDemo />} minHeight={840}>
        <Prose>
          Read a wire from 1 to 4 as <em>the token in place 1 goes to place 4</em>. Doing the same thing again and again sends each token round its own loop. Written as loops, a permutation stops being a jumble: you can see at once how often it must be repeated before
          everything is back, and which tokens will never meet.
        </Prose>
        <Formula>
          the number c(n, k) with k loops satisfies
          <br />
          c(n, k) = c(n − 1, k − 1) + (n − 1) · c(n − 1, k)
        </Formula>
        <Prose>
          The rule is a story about the last token, n. Either it sits in a loop of its own, or it was slipped into an existing loop just after one of the other n − 1 tokens. These counts are the Stirling numbers of the first kind.
        </Prose>
      </DemoSection>

      <DemoSection title="How Many Shuffles Mix a Deck?" try="Shuffle a new deck once, twice, seven times. Watch how many rising lines the old order has left." demo={<RiffleShuffle />} minHeight={900}>
        <Prose>
          In a new deck every card stands just below the one before it, and the picture is a single line. A riffle cuts the deck and drops the two packets into each other without changing the order inside either. So one line becomes two, two become at most four, and a
          deck that still shows only eight long lines after three riffles is easy to recognise.
        </Prose>
        <Result name="Dave Bayer and Persi Diaconis, 1992">
          After k riffles of n cards, an order with r rising sequences has probability C(2<sup>k</sup> + n − r, n) / 2<sup>kn</sup>.
        </Result>
        <Prose>
          From that one formula the distance to a perfectly mixed deck can be worked out exactly, and the demo does so. For 52 cards it stays at 1.000 through the fourth riffle, falls to 0.334 at the seventh, and then halves with each riffle after that. Hence the
          advice to riffle seven times.
        </Prose>
        <Drawer title="Where the formula comes from">
          <p>
            Turn the shuffle round in time. Give each card a random 0 or 1 and pull the zeros to the top, keeping their order. That is a riffle played backwards. Do it k times and each card has collected a random string of k binary digits, so the deck has been sorted
            by a random number from 0 to 2<sup>k</sup> − 1.
          </p>
          <p>
            Counting the ways to hand out those numbers so that a given order comes out is a stars and bars problem: the numbers must never fall along the deck, and must rise at each of the r − 1 places where a new rising sequence begins. That leaves C(2<sup>k</sup> + n
            − r, n) ways out of 2<sup>kn</sup>.
          </p>
          <p>
            The model behind it, due to Edgar Gilbert, Claude Shannon and Jim Reeds, cuts the deck like a run of coin tosses and drops cards in proportion to the packets. It fits the riffles of real people quite well.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="Ringing the Changes" try="Ring it with the sound on. Then compose your own: choose the next row again and again without a repeat." demo={<RingTheChanges />} minHeight={1080}>
        <Prose>
          A church bell that swings full circle is too heavy to hurry. From one row to the next a bell can move one place earlier or later, and no more. Since the seventeenth century English ringers have asked for every order of their bells under that rule, without
          repeating one. In today’s words they were looking for a closed walk through all the vertices of a graph.
        </Prose>
        <Prose>
          One swap at a time is enough to do it, by a recipe known to ringers in the 1600s and found again by Hugo Steinhaus, Selmer Johnson and Hale Trotter around 1960. Carry the largest bell from one side to the other; when it reaches the edge, make one move of the
          same recipe with the bells that are left. All 40,320 changes on eight bells have been rung by one band without a break, at Loughborough in July 1963. It took just under 18 hours.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'Every permutation splits into loops in exactly one way, and repeating it brings everything home after the least common multiple of their lengths.',
          'Swapping two values always changes the number of loops by one.',
          'A riffle at most doubles the number of rising sequences, which is why three or four riffles cannot mix a deck.',
          'All n! orders can be visited one after another by swapping neighbours.',
        ]}
      >
        <ModuleLink href="/group-theory">Group Theory</ModuleLink> for permutations that can be multiplied, <LessonLink slug="inclusion-exclusion">Inclusion and Exclusion</LessonLink> for permutations that move everything, and{' '}
        <LessonLink slug="young-tableaux-and-growing-shapes">Young Tableaux</LessonLink> for the shape hidden in a random one.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
