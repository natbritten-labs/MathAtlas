import React from 'react';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DemoSection, LessonLink, Prose } from '@/components/GraphTheory/shared/DemoSection';
import { AnOutbreak } from '@/components/GraphTheory/Spreading/AnOutbreak';
import { DieOutOrTakeOff } from '@/components/GraphTheory/Spreading/DieOutOrTakeOff';
import { ThroughTheNet } from '@/components/GraphTheory/Spreading/ThroughTheNet';

export default function SpreadingPage() {
  return (
    <GraphTheoryPageLayout slug="spreading">
      <PageHeader title="Spreading" theme="teal">
        <p>
          A rumour, a fire, a computer virus and an infection have something in common: they pass along the links of a network, and they either die out or go far. Which of the two happens depends on how easily they are passed on, and just as much on the shape of the network. The models here are kept as simple as possible to make that visible.
        </p>
      </PageHeader>

      <DemoSection title="An Outbreak and Whom to Protect" try="Let it spread. Then protect the same number of people by a different rule, and compare the averages." demo={<AnOutbreak />} minHeight={1330}>
        <Prose>
          Everyone in this network is healthy, ill or recovered. Someone who is ill passes it along each link at a fixed rate and recovers after a while. William Kermack and Anderson McKendrick studied such models in 1927, for a population in which everybody meets everybody. On a network it also matters who is linked to whom.
        </Prose>
        <Prose>
          Protecting the best connected works best, but one would need to know the whole network. In 2003 Reuven Cohen, Shlomo Havlin and Daniel ben-Avraham suggested a way round this: ask people picked at random to name a friend, and protect the friend. It uses the fact that <LessonLink slug="properties">your friends have more friends than you</LessonLink>, on average.
        </Prose>
      </DemoSection>

      <DemoSection title="Die Out or Take Off" try="Each dot is one outbreak. Drag the amber line across the threshold, then switch to the network with hubs." demo={<DieOutOrTakeOff />} minHeight={1070}>
        <Prose>
          Now make it simpler still: every link passes it on with the same chance, once. Then you can say exactly where the turning point lies.
        </Prose>
        <TheoremProof kind="Theorem" name="the threshold" statement={<>In a large network joined at random with given numbers of links, let ⟨k⟩ be the mean number of links and ⟨k<sup>2</sup>⟩ the mean of its square. Large outbreaks are possible exactly if the chance T of passing it on is greater than ⟨k⟩/(⟨k<sup>2</sup>⟩ − ⟨k⟩).</>}>
          <p>
            Here is the idea. Someone with k links is k times as likely to be at the end of a random link as someone with one. So a person who has just caught it has k links with a chance in proportion to k, and k − 1 of them lead onwards. On average that makes ⟨k(k − 1)⟩/⟨k⟩ ways onwards, and each is taken with chance T. Close to its start, a large random network looks like a tree, so nothing is counted twice. The product is the mean number of
            new cases for each case. If it is at most 1, the outbreak dies out, and if it is greater than 1, it can grow without limit.
          </p>
        </TheoremProof>
        <Prose>
          The mean of the square is large if there are hubs. In 2001 Romualdo Pastor-Satorras and Alessandro Vespignani pointed out what follows for networks with a strong enough power law: as they grow, the threshold sinks to zero.
        </Prose>
        <DeepDive title="Two numbers that are the same" accentColor="teal">
          <p>
            The white curve shows the share that a large outbreak reaches. It is also the chance that an outbreak becomes large at all. To see why, decide for every link beforehand whether it would pass the thing on, and keep only those that would. What remains is a random graph with a giant piece. An outbreak is large if it starts in the giant piece, and it then reaches all of it. So the chance and the share are both the size of this
            piece, as in <LessonLink slug="random-graphs">Random Graphs</LessonLink>. This is special to the simple model: once people are ill for different lengths of time, the two numbers come apart.
          </p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Through the Net" try="Raise the chance slowly and watch for a teal piece that reaches both amber bars." demo={<ThroughTheNet />} minHeight={1130}>
        <Prose>
          Can water seep through a porous stone? Simon Broadbent and John Hammersley asked this in 1957 and turned it into a question about graphs. Take a square net and open each link with chance p. Is there a way across? The larger the net, the more suddenly the answer changes, and it changes at one half.
        </Prose>
        <TheoremProof kind="Theorem" name="a fair game" statement="In a net with n rows and n + 1 columns, whose links are open with chance 1/2, the chance of a way from the first column to the last is exactly 1/2, for every n.">
          <p>
            Think of the closed links as gaps in a fence. Either there is a way across along open links, or there is a way from top to bottom that passes only through gaps, and never both. The second kind of way runs in a net of its own, with a point in each cell of the first net and rows of points above and below it. Turned by a quarter, that net has the same shape as the first: n rows and n + 1 columns. Its links are the gaps, which also occur
            with chance 1/2. So the two events have the same chance, and one of them always happens.
          </p>
        </TheoremProof>
        <Prose>
          That the turning point for the infinite net is exactly one half is much harder. Ted Harris proved in 1960 that there is no infinite piece at one half, and Harry Kesten proved in 1980 that there is one for every larger chance.
        </Prose>
        <DeepDive title="What happens exactly at the turning point?" accentColor="teal">
          <p>
            In the plane there is no infinite piece at the turning point itself. The same was proved in dimension 11 and above, by Robert Fitzner and Remco van der Hofstad in 2017, after Takashi Hara and Gordon Slade had done it for much higher dimensions in 1990. For ordinary space the question stayed open for decades.
          </p>
          <p>
            Between August and October 2026 proofs for the missing dimensions were released that had been found with AI systems: one from Anthropic for every dimension from 2 on, and one from OpenAI for dimension 3. Both come with a formal proof in Lean, for nets whose links are open or closed at random, as in the demo. In November Carlos Toledo, who had no part in them, wrote down the usual textbook statement in Lean, derived it from each of the formal proofs, and had the result checked by two programs. Arthur Blanc-Renaudie has written an exposition of the central step.
          </p>
          <p>
            The status as of December 2026 is therefore: <strong>Lean proof, re-checked independently, not yet refereed</strong>.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>What spreads either dies out or reaches a sizeable share of the network, with a sharp threshold in between.</li>
          <li>Hubs lower the threshold, and protecting them helps far more than protecting people at random.</li>
          <li>A friend of a random person is a good guess at a well-connected one.</li>
          <li>In a square net, ways across appear when half of the links are open.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also: <LessonLink slug="random-graphs">Random Graphs</LessonLink>, <LessonLink slug="real-networks">Real Networks</LessonLink>, <ModuleLink href="/fractals">Fractals</ModuleLink>, on shapes like the pieces at the turning point, and <ModuleLink href="/diff-equations">Differential Equations</ModuleLink>, on models without a network.
        </p>
      </SummaryCard>
    </GraphTheoryPageLayout>
  );
}
