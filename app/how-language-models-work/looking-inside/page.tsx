import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { InductionHunt } from '@/components/LanguageModels/Inside/InductionHunt';
import { PatchingMap } from '@/components/LanguageModels/Inside/PatchingMap';
import { LinearProbe } from '@/components/LanguageModels/Inside/LinearProbe';

export const metadata: Metadata = {
  title: 'Looking Inside | How Language Models Work | MathAtlas',
  description:
    'Find the attention heads a model needs to copy by switching them off, trace where a word’s influence flows with activation patching, and read whether a token is inside a quotation off the residual stream with a linear probe.',
};

export default function LookingInsidePage() {
  return (
    <LanguageModelsPageLayout slug="looking-inside">
      <Opening title="Looking Inside">
        Every number inside a language model can be read, which makes it unlike a brain. Reading them is not the same as understanding them. Interpretability research tries to turn the numbers into explanations, and its most
        convincing tools are experiments: change something inside and see what happens to the output.
      </Opening>

      <Part
        title="Finding the Copying Heads"
        intro="A small model trained only on runs of random words that repeat. Score its attention heads, then switch them off one at a time and see which ones the copying needs."
        demo={<InductionHunt />}
        minHeight={820}
      >
        <Prose>
          Copying what came before is one of the first things language models learn, because text repeats: names, phrases, whole lines of code. Catherine Olsson and colleagues at Anthropic (2022) traced it to induction heads, which
          look back to an earlier copy of the current token and predict whatever followed it then, and linked their appearance to a sudden drop in loss during training, the step in the second chart. This small model copies just as
          well, but switching heads off shows it does so by a somewhat different route: the same skill can be built more than one way.
        </Prose>
        <Drawer title="Why switching off beats looking at attention">
          <p>
            An attention pattern says where a head reads from, not what it does with what it reads or whether later layers use it. A head can attend strongly and matter little, or attend diffusely and matter a great deal. Ablation
            tests the effect directly, though it has its own catch: removing a head can let others compensate, and a head that is never normally zero can make a model behave unlike its normal self when zeroed.
          </p>
        </Drawer>
      </Part>

      <Part
        title="Activation Patching"
        intro="Two prompts that differ in one word. Run the second, copy in one vector from the first, and see how much of the first prompt’s answer comes back."
        demo={<PatchingMap />}
        minHeight={760}
      >
        <Prose>
          At the bottom of the stack, the difference between the prompts sits only where the words differ. By the top, it has to have reached the last position, since that is where the next word is chosen. Patching shows when and
          where it moves: a map of information flow made by intervening, not by reading weights. Kevin Meng and colleagues (2022) used the method to find where models recall facts.
        </Prose>
      </Part>

      <Part
        title="A Linear Probe"
        intro="Train a straight-line classifier on the story model’s stream to tell whether each token is inside a quotation, layer by layer, and test it on passages it never saw."
        demo={<LinearProbe />}
        minHeight={720}
      >
        <Prose>
          Nobody told the model about quotation marks; it only learned to predict text. But the probe can read “inside a quotation” off the stream far better after a few layers than before any, so the model has computed something
          like it. Probes have found much richer properties in larger models, such as the state of a board game in a model trained only on lists of moves (Kenneth Li and colleagues, 2023). The idea that such properties are
          directions in the stream is the same one met in <Link href="/how-language-models-work/meaning-as-direction" className={LINK}>Meaning as Direction</Link>.
        </Prose>
        <Drawer title="What a probe can and cannot show">
          <p>
            A probe that succeeds shows that the information can be decoded from the stream with a straight line. It does not show that the model uses it: Yonatan Belinkov (2022) reviews the difficulties. Interventions close the gap
            by changing the direction the probe found and seeing whether the output changes. Anthropic, OpenAI, Google DeepMind and academic groups have used sparse autoencoders to split the stream into many such directions at once;
            how faithfully they capture what models do is still being worked out.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Every number in a model can be read; interpretability tries to explain them, mostly by intervening.',
          'Switching heads off shows which ones a behaviour needs. Attention patterns alone do not explain the output.',
          'Activation patching copies one vector between runs to map where information flows.',
          'A linear probe shows a property can be read from the stream at some layer, not that the model uses it.',
          'Findings in small models can guide work on large ones, but do not show how large models work.',
        ]}
      >
        <Link href="/how-language-models-work/paying-attention" className={LINK}>Paying Attention</Link> and <Link href="/how-language-models-work/the-residual-stream" className={LINK}>The Residual Stream</Link> for the parts
        examined here, and <ModuleLink href="/machine-learning/attention-and-transformers">Attention and Transformers</ModuleLink> for a head built by hand.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
