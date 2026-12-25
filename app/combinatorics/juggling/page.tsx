import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { Closing, DemoSection, Drawer, LessonLink, Opening, Prose, Result } from '@/components/Combinatorics/shared/Lesson';
import { JuggleSiteswap } from '@/components/Combinatorics/Juggling/JuggleSiteswap';
import { JugglingCards } from '@/components/Combinatorics/Juggling/JugglingCards';
import { StateGraph } from '@/components/Combinatorics/Juggling/StateGraph';

export default function JugglingPage() {
  return (
    <CombinatoricsPageLayout slug="juggling">
      <Opening title="The Mathematics of Juggling">
        Two hands take turns, one throw on each beat. Write down how many beats pass before each ball is thrown again, and a juggling pattern becomes a short row of digits. Some rows can be juggled and some cannot, and there is an exact count of those that can.
      </Opening>

      <DemoSection title="Type a Pattern" try="Type digits or pick a pattern. Then tap two throws and let them trade landing places." demo={<JuggleSiteswap />} minHeight={1080}>
        <Prose>
          In 531 the first ball comes back after five beats, the next after three and the third after one, and then it all repeats. Odd throws cross to the other hand and even throws return to the same one. A 0 is an empty hand and a 2 is a ball held still. Several groups of jugglers hit
          upon this notation independently in the 1980s. It is called siteswap, after the trade you can make in the demo.
        </Prose>
        <Result
          name="which rows can be juggled, and with how many balls"
          proof={
            <>
              <p>
                Beat i sends its ball to beat i + a<sub>i</sub>. The row can be juggled when no two balls arrive together, and because it repeats every n beats it is enough to look at the remainders after division by n. They must be a rearrangement of 0 to n − 1.
              </p>
              <p>
                For the balls, watch a long stretch of time. Each ball always has exactly one throw under way, and a throw of a lasts a beats. So over many beats the lengths of all throws add up to the number of balls times the number of beats, apart from a bit at each end. The average
                throw is therefore the number of balls.
              </p>
            </>
          }
        >
          A row a<sub>1</sub>, …, a<sub>n</sub> can be juggled exactly when the numbers i + a<sub>i</sub> leave n different remainders on division by n. The number of balls is the average of the throws.
        </Result>
        <Drawer title="Why high throws are hard">
          <p>
            A ball that stays up for a time t rises to a height of gt²/8. Twice the time means four times the height. At the same pace, a cascade with 7 balls has to go far more than 7/5 as high as one with 5, and a small error in the angle grows along with the height.
          </p>
          <p>
            Claude Shannon, the founder of information theory, was also a juggler. He wrote down the balance that every steady pattern obeys: the time a ball spends in the air and in a hand, times the number of hands, equals the time a hand spends full and empty, times the number of
            balls. He built machines that juggled, too.
          </p>
        </Drawer>
      </DemoSection>

      <DemoSection title="A Deck That Holds Every Pattern" try="Drag on the cards to choose how high each ball goes. The figure juggles whatever you lay out." demo={<JugglingCards />} minHeight={900}>
        <Prose>
          Order the balls by when they will come down, soonest at the bottom. On each beat the lowest ball lands and goes back up, and the only choice is where in the order it goes. With three balls there are three places, plus the choice of an empty hand. That makes four cards, and any row of
          them is a pattern.
        </Prose>
        <Result
          name="Buhler, Eisenbud, Graham and Wright, 1994"
          proof={
            <p>
              With cards 0 to b there are (b + 1)<sup>n</sup> rows of length n. Every row makes a pattern with at most b balls, and each such pattern can be read back into its row, so no pattern is missed or made twice. A pattern has fewer than b balls exactly when card b is never used, which
              leaves b<sup>n</sup> rows. Take these away.
            </p>
          }
        >
          There are (b + 1)<sup>n</sup> − b<sup>n</sup> patterns of n throws with exactly b balls.
        </Result>
        <Prose>
          The four authors, all of them jugglers, first proved it in another way. The cards came two years later, from Richard Ehrenborg and Margaret Readdy. The count includes patterns that repeat sooner, such as 333 among the patterns of length 3, and it counts 531 and 315 separately although
          they look the same once they are going.
        </Prose>
      </DemoSection>

      <DemoSection title="A Map of What Can Come Next" try="Tap a yellow number to throw, and try to find your way back to where you started." demo={<StateGraph />} minHeight={1000}>
        <Prose>
          Freeze a juggler between two throws. All that matters for the future is on which beats a ball will come down. Write a dot for each. These states are the places on a map, and each throw is a road to another state. Every closed walk is a pattern, and every pattern is a closed walk.
        </Prose>
        <Prose>
          In the ground state the balls land one after another with no gap. Patterns that pass through it can be joined to each other at any time without a pause, which is why jugglers can go from 3 to 531 or 441 on the spot. Others, such as 51, never touch it and need a throw or two to get
          in and out.
        </Prose>
        <Prose>
          With b balls and throws up to h there are “h choose b” states, one for each choice of the beats that hold a ball. Finding closed walks that repeat no state is a question in <ModuleLink href="/graph-theory">graph theory</ModuleLink>, and for higher throws their number soon has to be
          found by computer.
        </Prose>
      </DemoSection>

      <Closing
        points={[
          'A pattern is a row of digits, and it can be juggled when no two balls land on the same beat.',
          'The average of the digits is the number of balls.',
          'There are (b + 1)ⁿ − bⁿ patterns of n throws with b balls, and a deck of b + 1 cards makes each of them once.',
          'Every pattern is a closed walk on a map whose places say when the balls will land.',
        ]}
      >
        <LessonLink slug="permutations">Permutations</LessonLink>, since every pattern hides one, <LessonLink slug="recurrences-and-growth">Recurrences and Growth</LessonLink> for walks on other small maps, and <ModuleLink href="/graph-theory">Graph Theory</ModuleLink>.
      </Closing>
    </CombinatoricsPageLayout>
  );
}
