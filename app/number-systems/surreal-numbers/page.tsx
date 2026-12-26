import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { NumberSystemsPageLayout } from '@/components/NumberSystems/NumberSystemsPageLayout';
import { DemoSection, Drawer, LINK, Opening, Prose, Result, Takeaways } from '@/components/NumberSystems/shared/DemoSection';
import { MakeNumberDemo } from '@/components/NumberSystems/Surreal/MakeNumberDemo';
import { SurrealCalculatorDemo } from '@/components/NumberSystems/Surreal/SurrealCalculatorDemo';
import { SurrealTreeDemo } from '@/components/NumberSystems/Surreal/SurrealTreeDemo';

export const metadata: Metadata = {
  title: 'Surreal Numbers | Number Systems | MathAtlas',
  description:
    'Grow a tree that holds every number, make new numbers out of two sets of old ones, and calculate with infinity minus one.',
};

export default function SurrealNumbersPage() {
  return (
    <NumberSystemsPageLayout slug="surreal-numbers">
            <Opening title="Surreal Numbers">
              What is infinity minus one? In this system the question has a good answer, and so has half of infinity, and its square root. All these numbers, and every real number too, come out of a single rule: whenever you have two sets of numbers, one below the other, there is a number between them. How far does that take you?
            </Opening>

            <DemoSection title="A Tree That Holds Every Number" try="Go to ω, then to ω − 1 and ω/2. Then zoom in just above 0 and look for ε." demo={<SurrealTreeDemo />} minHeight={1150}>
              <Prose>
                On day 0 there is nothing yet, so both sets must be empty, and the rule makes 0. On day 1 it makes −1 and 1. On day 2 come −2, −1/2, 1/2 and 2. Every day fills all the gaps, and yet after all the finite days only the fractions with denominators 2, 4, 8 and so on have been born.
              </Prose>
              <Prose>
                Then comes day ω, the first day after infinitely many. On it 1/3 is born, and √2, and π, and every other real number that was missing. So is ω, above every whole number. So is ε, above 0 and below every fraction. And the days go on.
              </Prose>
              <Drawer title="Where these numbers come from">
                <p>John Horton Conway came upon them around 1970 while he was studying the endgames of Go, where a position falls apart into smaller games that are added up. Some games behave exactly like numbers. Donald Knuth heard of the idea, wrote a short novel in which two people work it out on a beach, and gave the numbers their name. It appeared in 1974, two years before Conway’s own book <em>On Numbers and Games</em>.</p>
                <p><ModuleLink href="/game-theory/games-as-numbers">Games as Numbers</ModuleLink> shows the games themselves.</p>
              </Drawer>
            </DemoSection>

            <DemoSection title="Make a Number from Two Sets" try="Put 0 on the left and 1 on the right. Then replace the 1 by the whole row 1, 1/2, 1/4, …" demo={<MakeNumberDemo />} minHeight={1000}>
              <Prose>
                A number is written {'{'} L | R {'}'}, where L and R are sets of older numbers and nothing in L is above or equal to anything in R. It stands for the oldest number that lies above all of L and below all of R.
              </Prose>
              <Result
                kind="Theorem"
                name="Conway, 1976"
                statement={<>The surreal numbers, with order, sum and product defined from the two sets, obey all the laws of an ordered field: you can add, subtract, multiply and divide by anything but 0. Every ordered field whose elements form a set sits inside them.</>}
              >
                <p>The definitions are short. With x = {'{'} x<sub>L</sub> | x<sub>R</sub> {'}'} and y in the same way, the sum is x + y = {'{'} x<sub>L</sub> + y, x + y<sub>L</sub> | x<sub>R</sub> + y, x + y<sub>R</sub> {'}'}. All sums inside the brackets are of older pairs, so nothing goes round in circles. Each law is proved by the same trick: if it holds for all older numbers, it holds for these.</p>
                <p>There are too many surreal numbers to form a set. They are a proper class, as the ordinals are. So the word “field” is used with a pinch of salt.</p>
              </Result>
            </DemoSection>

            <DemoSection title="Calculate with Infinity" try="Work out ω·ε. Then type something of your own, such as (w − 1)/2." demo={<SurrealCalculatorDemo />} minHeight={1350}>
              <Prose>
                Because the laws of arithmetic hold, you can calculate as you always do. (ω + 1)(ω − 1) is ω<sup>2</sup> − 1. The number ω + 1 is larger than ω, and 2ω is larger still. And ω·ε is exactly 1.
              </Prose>
              <Formula>√ω · √ω = ω,  and  1, 2, 3, … &lt; √ω &lt; ω/2 &lt; ω − 1 &lt; ω</Formula>
              <Drawer title="This is not the infinity of set theory">
                <p>Cantor’s ordinals count positions in a queue. There 1 + ω is ω, because one person more at the front of an endless queue makes no difference, while ω + 1 is something new. Nothing like ω − 1 exists. The surreal numbers contain every ordinal, but they add in a gentler way, in which the order of the terms does not matter.</p>
                <p>Neither of them has to do with the sign ∞ in limits, which is not a number at all.</p>
              </Drawer>
              <Prose>
                Is it good for anything? As numbers for games, yes. For calculus the system is still under construction. There is an exponential function and, in recent work, a way to differentiate, while a satisfactory integral is a matter of current research.
              </Prose>
            </DemoSection>

            <Takeaways points={[
              <>One rule makes them all: the number { '{' } L | R { '}' } is the oldest one between two sets.</>,
              <>After the finite days you have only halves, quarters and so on. The other real numbers, ω and ε are born together on day ω.</>,
              <>ω − 1, ω/2 and √ω are numbers with the usual laws. They are not Cantor’s ordinals, although those are in there too.</>,
            ]}>
              <Link href="/number-systems/infinitely-small" className={LINK}>Infinitely Small</Link> for two other ways to have very small numbers, <Link href="/number-systems/the-holes-in-the-line" className={LINK}>The Holes in the Line</Link> for cuts between fractions, and <ModuleLink href="/set-theory/ordinals-and-the-continuum">Ordinals and the Continuum</ModuleLink> for days that go beyond every finite one.
            </Takeaways>
    </NumberSystemsPageLayout>
  );
}
