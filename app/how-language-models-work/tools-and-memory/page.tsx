import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, Fact, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { WindowForgets } from '@/components/LanguageModels/Tools/WindowForgets';
import { SearchThenAnswer } from '@/components/LanguageModels/Tools/SearchThenAnswer';
import { CalculatorOnCall } from '@/components/LanguageModels/Tools/CalculatorOnCall';

export const metadata: Metadata = {
  title: 'Tools and Memory | How Language Models Work | MathAtlas',
  description:
    'Push a note out of a model’s context window and watch it forget, search a library to answer about strangers, and connect a calculator to a model that is poor at sums, then break it.',
};

export default function ToolsAndMemoryPage() {
  return (
    <LanguageModelsPageLayout slug="tools-and-memory">
      <Opening title="Tools and Memory">
        A language model on its own has no memory of yesterday, cannot open a web page and is unreliable at long sums. Assistants do all three. The trick is always the same: ordinary programs around the model put text in front of it and act
        on the text it writes. Here are three small models with exactly that arrangement.
      </Opening>

      <Part
        title="The Edge of the Window"
        intro="Tell the model something, then keep talking. Slide more text in between and watch the moment it forgets."
        demo={<WindowForgets />}
        minHeight={760}
      >
        <Fact kind="Definition" name="context window">
          The context window is the largest number of tokens a model reads at once: the conversation so far, any documents and instructions, and the reply it is writing all have to fit. Whatever falls outside has no effect on the next token.
        </Fact>
        <Prose>
          A chat feels like talking to someone who remembers, because the program sends the whole conversation again with every message. When it grows too long, something has to give: old messages are dropped, or summarised, or stored
          elsewhere to be looked up later. Features sold as “memory” work this way too, by saving notes and putting them back into the window. Reading a longer window also costs more, which is the subject of{' '}
          <Link href="/how-language-models-work/making-it-fast" className={LINK}>Making It Fast</Link>.
        </Prose>
      </Part>

      <Part
        title="Search, Then Answer"
        intro="A library of notes the model never read, with a small search engine in front. Ask about anyone in it, then misspell the name."
        demo={<SearchThenAnswer />}
        minHeight={820}
      >
        <Prose>
          The library can be updated, checked and cited without touching the model, which is why so many systems are built this way. The weak link moves from the model to the search. If the wrong note comes back, the answer is about the wrong
          person, and it reads just as smoothly. <Link href="/how-language-models-work/making-things-up" className={LINK}>Making Things Up</Link> tries the same model with notes that are false.
        </Prose>
      </Part>

      <Part
        title="A Calculator on Call"
        intro="This model is poor at arithmetic, but it has learned to ask for help. Give it a sum, then break the calculator, then take it away."
        demo={<CalculatorOnCall />}
        minHeight={760}
      >
        <Prose>
          A tool call is just text in an agreed format. The program running the model watches for it, pauses the writing, does what was asked, adds the result to the text and lets the model carry on. The tool can be a search engine, a
          database, a program that runs code or another model. Repeat the loop, letting each result decide the next call, and you have what is usually called an agent. Timo Schick and colleagues (Toolformer, 2023) and Shunyu Yao and colleagues
          (ReAct, 2022) are two early accounts. In November 2024 Anthropic published the Model Context Protocol, one common format for such connections; since December 2025 it has been run by a foundation under the Linux Foundation, set up with
          Block and OpenAI.
        </Prose>
        <Drawer title="What can go wrong when text can act">
          <p>
            Once a model’s text can send messages or change files, a mistake does more than mislead. There is also a new way to attack it. Everything in the window is text, and the model has no sure way to tell its owner’s instructions from
            instructions hidden in a web page it was asked to read. Kai Greshake and colleagues (2023) showed this working against real products and named it indirect prompt injection.
          </p>
          <p>
            Training helps, but nobody has shown a complete fix inside the model. So the limits are put outside it: give each tool as little power as possible, ask a person before anything that cannot be undone, and keep a record of every call.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A model’s weights do not change while it talks. What it knows of a conversation is what is in its context window.',
          'Text that slides out of the window is gone, and the model does not notice.',
          'Search puts fresh, checkable text in front of a model; the answer is only as good as what the search finds.',
          'A tool call is text in an agreed format. A program does the work and writes the result back.',
          'A model that expects a result and gets none may write one itself.',
        ]}
      >
        <Link href="/how-language-models-work/making-things-up" className={LINK}>Making Things Up</Link> for the same village model on its own, <Link href="/how-language-models-work/meaning-as-direction" className={LINK}>Meaning as
        Direction</Link> for vectors that let a search match meanings, and <ModuleLink href="/proof-assistants/machines-that-find-proofs">Machines That Find Proofs</ModuleLink> for models whose tool checks every step.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
