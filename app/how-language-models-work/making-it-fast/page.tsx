import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WhatANumberCosts } from '@/components/LanguageModels/Fast/WhatANumberCosts';
import { KVCacheTiming } from '@/components/LanguageModels/Fast/KVCacheTiming';
import { Quantise } from '@/components/LanguageModels/Fast/Quantise';

export const metadata: Metadata = {
  title: 'Making It Fast | How Language Models Work | MathAtlas',
  description:
    'Work out the memory and arithmetic of GPT-3, Llama 3 and DeepSeek-V3 from their published shapes, time the key–value cache on your own device, and round a real model’s weights to fewer bits.',
};

export default function MakingItFastPage() {
  return (
    <LanguageModelsPageLayout slug="making-it-fast">
      <Opening title="Making It Fast">
        Every token a model writes means passing through all of its weights once. For a model with hundreds of billions of weights, serving millions of people, that arithmetic and the memory to hold it are most of the cost of running
        it. Much of the engineering of language models is about paying less of it.
      </Opening>

      <Part
        title="What a Number Costs"
        intro="Pick a published model, a precision and a conversation length, and see the memory and arithmetic that follow from its shape."
        demo={<WhatANumberCosts />}
        minHeight={620}
      >
        <Prose>
          Two numbers dominate. The weights must be held in fast memory, and every new token reads all of them, so speed is often limited by how fast memory can be read rather than by arithmetic. And the key–value cache grows with
          every token of every conversation. Grouped-query attention, used by Llama 3, shares keys and values among several query heads; DeepSeek’s multi-head latent attention compresses them; a mixture of experts, as in DeepSeek-V3, uses
          only a fraction of the weights for each token. <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> explains memory and why reading it is slow.
        </Prose>
      </Part>

      <Part
        title="The Key–Value Cache"
        intro="Write the same 100 tokens twice on your own device: once keeping every layer’s keys and values, once recomputing everything for each new token."
        demo={<KVCacheTiming />}
        minHeight={600}
      >
        <Prose>
          Without the cache, writing n tokens costs work proportional to 1 + 2 + … + n, about n<sup>2</sup>/2 passes over a token; with it, each token passes through the layers once, though its attention still reads every stored key. This
          is why the first token of a reply takes longest to arrive: the whole prompt must be processed and cached, after which tokens follow quickly.
        </Prose>
      </Part>

      <Part
        title="Fewer Bits per Number"
        intro="Round every weight of the story model to fewer bits and see what it costs in quality."
        demo={<Quantise />}
        minHeight={500}
      >
        <Prose>
          Training uses 16- or 32-bit numbers, but a trained model usually works almost as well with its weights rounded to 8 bits, and often to 4, which halves or quarters the memory and the time spent reading it. Below that, quality
          falls quickly unless the model is trained with the rounding in mind.
        </Prose>
        <Drawer title="Why rounding costs so little at first">
          <p>
            With b bits and a scale s chosen per row, a weight w is stored as s·round(w/s), an error of at most s/2. A row’s output is a sum of many weights times inputs, and independent rounding errors partly cancel, so the error in the
            sum grows only like the square root of the number of terms. Each bit removed doubles s and so doubles the error, which is why the damage is small at 8 bits and grows quickly below 4.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'Every new token passes through all the weights a model uses, so memory and arithmetic per token set the cost of running it.',
          'The key–value cache stores earlier tokens’ keys and values so they are not recomputed, at the price of memory that grows with the conversation.',
          'Grouped-query and latent attention shrink the cache; mixtures of experts use only some weights per token.',
          'Weights can usually be rounded to 8 or 4 bits with little loss; below that quality drops quickly.',
          'Published shapes let anyone work out these costs; many leading models do not publish them.',
        ]}
      >
        <Link href="/how-language-models-work/bigger-and-bigger" className={LINK}>Bigger and Bigger</Link> for the cost of training, and <Link href="/how-language-models-work/where-am-i" className={LINK}>Where Am I?</Link> for the positions
        that long contexts depend on.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
