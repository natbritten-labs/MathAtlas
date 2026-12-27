import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { DiffEquationsPageLayout } from '@/components/DiffEquations/DiffEquationsPageLayout';
import { Closing, Drawer, Fact, Formula, LINK, Opening, Part, Prose } from '@/components/DiffEquations/shared/Part';
import { FenceDemo } from '@/components/DiffEquations/Living/FenceDemo';
import { IndividualsDemo } from '@/components/DiffEquations/Living/IndividualsDemo';
import { PredatorPreyDemo } from '@/components/DiffEquations/Living/PredatorPreyDemo';
import { VanDerPolDemo } from '@/components/DiffEquations/Living/VanDerPolDemo';

export const metadata: Metadata = {
  title: 'Living Systems and Limit Cycles | Differential Equations | MathAtlas',
  description: 'Hunt foxes and rabbits and meet Volterra’s paradox, count animals one by one until they die out, fence in a flow to prove that it must go round, and kick a heartbeat.',
};

export default function NonlinearPage() {
  return (
    <DiffEquationsPageLayout slug="nonlinear">
      <Opening title="Living Systems and Limit Cycles">
        Foxes eat rabbits, and then there are too few rabbits. Hearts beat, and yeast can pulse with chemicals for hours. Why do living things so often go round and round, and which of these rhythms survive a disturbance?
      </Opening>

      <Part title="Foxes and Rabbits" intro="Shoot half the foxes at a moment of your choice. Then hunt both kinds steadily and look at the averages." demo={<PredatorPreyDemo />} minHeight={1150}>
        <Prose>
          Alone, rabbits multiply and foxes starve. When they meet, foxes gain and rabbits lose. Alfred Lotka wrote down such equations in 1920 and Vito Volterra, on his own, in 1926. Neither number ever settles. The path goes round the point of rest and closes.
        </Prose>
        <Formula>x′ = x(a − by), &nbsp; y′ = y(cx − d)</Formula>
        <Fact name="Closed loops, steady averages">
          Let a, b, c, d &gt; 0. The quantity cx − d ln x + by − a ln y is constant along every solution with x, y &gt; 0. Each such solution other than the point of rest (d/c, a/b) is a closed loop round it, and the averages of x and y over one round are exactly d/c and a/b.
        </Fact>
        <Prose>
          If hunting takes a share h of both kinds, a becomes a − h and d becomes d + h. As long as h &lt; a, the average number of prey goes up and that of predators goes down. A solver that draws spirals here has made an error: the loops of this model close.
        </Prose>
        <Drawer title="Why the averages do not care">
          <p>Divide the first equation by x. This gives (ln x)′ = a − by. Over one round ln x returns to its first value, so its total change is 0. Then the average of a − by is 0 too, and the average of y is a/b. The second equation gives the average of x in the same way.</p>
          <p>The well-known records of lynx and hare pelts from Canada are often shown beside this model. They are a poor test of it. They count furs that were traded, not animals, and were put together from different regions and sources. In some stretches the hares even seem to follow the lynx.</p>
        </Drawer>
      </Part>

      <Part title="One Animal at a Time" intro="The same rates, but whole animals and real luck. Watch which fields go dark, and then change their size." demo={<IndividualsDemo />} minHeight={1250}>
        <Prose>
          An equation allows a thousandth of a fox, which can recover and found a new people. A field does not. When births and deaths happen one at a time and by chance, numbers wander from loop to loop until one kind is gone. The equation describes the average of very large numbers well for a limited time.
        </Prose>
        <Fact name="Large numbers follow the equation">
          Let the size of the field grow while births, deaths and meetings per area stay the same, and let the first densities tend to those of the equation. Then over any fixed length of time the random densities tend to its solution (Thomas Kurtz, 1970). Over unlimited time this says nothing: on every finite field in this model the foxes or the rabbits die out for certain.
        </Fact>
      </Part>

      <Part title="Build a Fence" intro="Drag the posts until every arrow on the fence points in. Then you have proved something." demo={<FenceDemo />} minHeight={1050}>
        <Prose>
          How can one be sure that a system goes round for ever if nobody can solve it? In the plane there is a trick. Two paths cannot cross, so a path that is locked in has little freedom. If it cannot get out and has nowhere to stop, it must wind onto a loop.
        </Prose>
        <Fact name="Poincaré–Bendixson theorem">
          Let x′ = F(x) be a law in the plane with F continuously differentiable. If a solution stays for all later times in a closed and bounded region that contains no point of rest, then it is a closed loop or spirals towards one.
        </Fact>
        <Prose>
          The point of rest inside your fence has to be cut out with a tiny second fence. That works if it drives all neighbours away. In space the theorem fails, because paths can pass over and under each other. There you find <Link href="/diff-equations/lorenz" className={LINK}>the Lorenz equations</Link>.
        </Prose>
        <Drawer title="How many loops can there be?">
          <p>David Hilbert asked in 1900 how many isolated loops a law can have if x′ and y′ are polynomials of degree n. It is the second half of his sixteenth problem. For degree 2, examples with four loops have been known since around 1980. Yulij Ilyashenko and Jean Écalle showed around 1991 that each single polynomial law has finitely many. Both proofs are very long, and in 2024 Melvin Yeung described a gap in Ilyashenko’s.</p>
          <p>Whether one bound works for all laws of the same degree has been open since then. Two claims appeared in the autumn of 2026. A manuscript released by OpenAI on 6 October claims a bound for every degree. A project published by Alex Gerko claims, with a proof in the language Lean, that four is the exact answer for degree 2. The Palomar registry ran that Lean proof again in December, by machine, which does not settle whether the formal statement says what Hilbert asked. As of 26 December 2026 neither has been refereed, and we list both as claimed.</p>
        </Drawer>
      </Part>

      <Part title="A Heart That Keeps Its Beat" intro="Kick it at different moments. Its size and rhythm come back. What does not?" demo={<VanDerPolDemo />} minHeight={1100}>
        <Prose>
          The loops of foxes and rabbits are fragile: every push moves the animals to another one for good. A heartbeat needs something better, a single loop that draws all others in. It is called a limit cycle. Van der Pol’s equation has friction that is negative for small swings and positive for large ones, so small swings grow and large ones shrink.
        </Prose>
        <Fact name="One loop for all">
          For every μ &gt; 0 the equation x″ − μ(1 − x²)x′ + x = 0 has exactly one closed loop, and every other solution except x = 0 tends to it. This is a case of a theorem of Alfred Liénard (1928).
        </Fact>
        <Prose>
          After a kick, only the timing is different. How much it shifts depends on the moment of the kick. That is how light resets your inner clock, and how fireflies and pacemaker cells come <ModuleLink href="/chaos/falling-into-step">into step</ModuleLink>.
        </Prose>
      </Part>

      <Closing points={[
        'Lotka and Volterra’s loops close, and their averages do not depend on the start.',
        'With single animals and chance, one of the two kinds dies out in the end.',
        'In the plane, a path that can neither leave nor rest must wind onto a loop.',
        'A limit cycle forgets a kick, except for the timing.',
      ]}>
        <Link href="/diff-equations/phase-portraits" className={LINK}>Phase Portraits</Link> for species that compete, <Link href="/diff-equations/bifurcations" className={LINK}>Bifurcations</Link> for how a loop is born, <ModuleLink href="/chaos">Chaos</ModuleLink> for what three unknowns can do, and <ModuleLink href="/cycles-and-chaos">Cycles and Chaos</ModuleLink> for the same loops in economies.
      </Closing>
    </DiffEquationsPageLayout>
  );
}
