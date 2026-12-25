import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';
import { ConjugacyAnimator } from '@/components/GroupTheory/Sylow/ConjugacyAnimator';
import { SylowCountingVerifier } from '@/components/GroupTheory/Sylow/SylowCountingVerifier';
import { SylowSubgroupFinder } from '@/components/GroupTheory/Sylow/SylowSubgroupFinder';

export default function SylowTheoremsPage() {
  return (
    <GroupTheoryPageLayout slug="sylow-theorems">
      <Opening title="Sylow Theorems">
        Lagrange’s theorem says which sizes a subgroup may have, but not that any of them occurs. In 1872 the Norwegian schoolteacher Ludwig Sylow showed that some must. From nothing but the order of a group, you can name subgroups it has to contain and come close to counting them.
      </Opening>

      <Part title="Axes You Can Carry" intro="Each colour is one Sylow subgroup, seen as the axes of its turns. Tap the tip of another axis, and a turn of the solid carries the chosen subgroup there." demo={<ConjugacyAnimator />} minHeight={900}>
        <Fact name="Sylow, 1872">
          Let <em>p</em><sup><em>k</em></sup> be the largest power of a prime <em>p</em> that divides the order of a finite group. Then the group has a subgroup of order <em>p</em><sup><em>k</em></sup>. All of them are conjugate, and their number leaves remainder 1 when divided by <em>p</em> and divides the order over <em>p</em><sup><em>k</em></sup>.
        </Fact>
      </Part>

      <Part title="Why They Must Exist" intro="Take every set of the right number of elements, and let the group push the sets around. Each disc is an orbit, with its size written in it. Tap one to see its sets move." demo={<SylowSubgroupFinder />} minHeight={1000}>
        <Drawer title="The count behind the proof">
          <p>
            Write the order as <em>n</em> = <em>p<sup>k</sup>m</em> with <em>m</em> not divisible by <em>p</em>, and let <em>q</em> = <em>p<sup>k</sup></em>. The number of sets with <em>q</em> elements is
          </p>
          <Formula>
            <em>n</em>(<em>n</em> − 1)(<em>n</em> − 2) … (<em>n</em> − <em>q</em> + 1) ÷ <em>q</em>(<em>q</em> − 1)(<em>q</em> − 2) … 1.
          </Formula>
          <p>
            Pair each factor <em>n</em> − <em>i</em> above with <em>q</em> − <em>i</em> below. The same power of <em>p</em> divides both, because it is the power that divides <em>i</em> (and for <em>i</em> = 0 both contain exactly <em>q</em>). So every <em>p</em> cancels, and the number of sets is not a multiple of <em>p</em>.
          </p>
          <p>
            Some orbit must then have a size that <em>p</em> does not divide. Orbit times stabiliser is <em>n</em>, so <em>q</em> divides the size of the stabiliser. On the other hand, take an element <em>x</em> of the set. The elements that keep the set in place send <em>x</em> to different elements of the set, so there are at most <em>q</em> of them. The stabiliser has exactly <em>q</em>.
          </p>
          <p>Helmut Wielandt found this proof in 1959. It says that the subgroup exists and it finds one, too.</p>
        </Drawer>
      </Part>

      <Part title="Orders That Cannot Be Simple" intro="A simple group has no normal subgroup but itself and the identity. Switch on an argument, and it crosses out every order it can deal with. Tap an order to see why." demo={<SylowCountingVerifier />} minHeight={1000}>
        <Prose>
          The arguments cross out almost everything. What stands at 60 and 168 stands for good: there is a simple group of each of those orders, the turns of the icosahedron and the group called PSL(2, 7). For a few others, such as 90 and 120, a finer argument is needed. <LessonLink slug="building-blocks">Building Blocks</LessonLink> shows why the group of order 60 is simple.
        </Prose>
      </Part>

      <Closing
        points={[
          'For each prime power that goes fully into the order there is a subgroup of that size.',
          'Sylow subgroups for the same prime are all conjugate, so they are all alike.',
          'Their number leaves remainder 1 when divided by the prime. If the only number allowed is one, the subgroup is normal.',
          'Counting alone shows that groups of most orders are not simple.',
        ]}
      >
        <ModuleLink href="/simple-groups/what-are-simple-groups">What Are Simple Groups?</ModuleLink>
      </Closing>
    </GroupTheoryPageLayout>
  );
}
