'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';

type Theme = 'counting' | 'architecture' | 'scale' | 'training';
interface Entry {
  year: number;
  theme: Theme;
  title: string;
  what: string;
  source: string;
}

const COLOUR: Record<Theme, string> = { counting: INK.token, architecture: INK.attention, scale: INK.mlp, training: INK.stream };
const THEME_NAME: Record<Theme, string> = { counting: 'counting and prediction', architecture: 'architecture', scale: 'scale', training: 'training methods' };

const ENTRIES: Entry[] = [
  { year: 1913, theme: 'counting', title: 'Letters as a chain', what: 'Andrey Markov counted how often a vowel follows a vowel in 20,000 letters of Pushkin’s Eugene Onegin: the first statistics of what comes next in text.', source: 'A. A. Markov, lecture to the St Petersburg Academy of Sciences, 1913' },
  { year: 1948, theme: 'counting', title: 'Text from statistics', what: 'Claude Shannon generated English-like text by sampling letters and words from counts of what follows what, the n-gram model.', source: 'C. E. Shannon, “A Mathematical Theory of Communication”, Bell System Technical Journal, 1948' },
  { year: 1951, theme: 'counting', title: 'How predictable is English?', what: 'Shannon had people guess text one letter at a time and estimated that English carries roughly one bit per letter.', source: 'C. E. Shannon, “Prediction and Entropy of Printed English”, Bell System Technical Journal, 1951' },
  { year: 2003, theme: 'architecture', title: 'Neural language model', what: 'Yoshua Bengio and colleagues predicted the next word with a neural network that learned a vector for every word, so similar words could share what was learned.', source: 'Y. Bengio, R. Ducharme, P. Vincent, C. Jauvin, Journal of Machine Learning Research, 2003' },
  { year: 2013, theme: 'architecture', title: 'Word vectors at scale', what: 'Tomas Mikolov and colleagues at Google trained word vectors cheaply on billions of words; directions in the space captured relations such as gender and tense.', source: 'T. Mikolov and others, word2vec papers, 2013' },
  { year: 2014, theme: 'architecture', title: 'Attention', what: 'Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio let a translation model look back at every source word, weighted by relevance, instead of squeezing a sentence into one vector.', source: 'D. Bahdanau, K. Cho, Y. Bengio, arXiv 1409.0473, 2014 (ICLR 2015)' },
  { year: 2017, theme: 'architecture', title: 'The transformer', what: 'Ashish Vaswani and colleagues at Google built a model from attention alone, which trains in parallel across a whole text: the design of every model on these pages.', source: 'A. Vaswani and others, “Attention Is All You Need”, NeurIPS 2017' },
  { year: 2018, theme: 'training', title: 'Pretrain, then adapt', what: 'OpenAI’s GPT and Google’s BERT were trained on large amounts of unlabelled text first and then adapted to particular tasks with little labelled data.', source: 'A. Radford and others (OpenAI), 2018; J. Devlin and others (Google), arXiv 1810.04805, 2018' },
  { year: 2020, theme: 'scale', title: 'Scaling laws and GPT-3', what: 'Jared Kaplan and colleagues found loss falling as a power law in size, data and compute; GPT-3, with 175 billion parameters, could do new tasks from a few examples in the prompt.', source: 'J. Kaplan and others, arXiv 2001.08361; T. Brown and others, arXiv 2005.14165, 2020' },
  { year: 2022, theme: 'scale', title: 'More data per parameter', what: 'Jordan Hoffmann and colleagues at DeepMind found that for a fixed budget, models had been too big and undertrained: about 20 tokens per parameter was better.', source: 'J. Hoffmann and others, arXiv 2203.15556, 2022' },
  { year: 2022, theme: 'training', title: 'Following instructions', what: 'Long Ouyang and colleagues at OpenAI fine-tuned GPT-3 on demonstrations and on human rankings of answers (RLHF); ChatGPT, released in November, was trained the same way. Anthropic’s Constitutional AI used a written list of principles to have a model judge answers itself.', source: 'L. Ouyang and others, arXiv 2203.02155; Y. Bai and others, arXiv 2212.08073, 2022' },
  { year: 2022, theme: 'training', title: 'Chain of thought', what: 'Jason Wei and colleagues at Google showed that prompting a large model to write out intermediate steps improved its answers to multi-step problems.', source: 'J. Wei and others, arXiv 2201.11903, 2022' },
  { year: 2023, theme: 'scale', title: 'Open weights, closed details', what: 'Meta released the weights of its LLaMA models for researchers; OpenAI’s GPT-4 report withheld size, data and training details, citing competition and safety. Both practices continue.', source: 'H. Touvron and others, arXiv 2302.13971; OpenAI, arXiv 2303.08774, 2023' },
  { year: 2024, theme: 'training', title: 'Trained to reason', what: 'OpenAI’s o1 was trained with reinforcement learning to produce long chains of thought before answering, and did better on mathematics and coding the longer it was allowed to think.', source: 'OpenAI, “Learning to Reason with LLMs”, September 2024' },
  { year: 2025, theme: 'training', title: 'An open recipe for reasoning', what: 'DeepSeek released the weights of its R1 reasoning model and described training it with reinforcement learning on problems with checkable answers.', source: 'DeepSeek-AI, arXiv 2501.12948, January 2025' },
];

const THEMES: (Theme | 'all')[] = ['all', 'counting', 'architecture', 'scale', 'training'];

/** A dated, sourced history from Markov's counts to reasoning models; pick an entry to read it. */
export function HistoryTimeline() {
  const [theme, setTheme] = useState<Theme | 'all'>('all');
  const [chosen, setChosen] = useState(6);
  const shown = ENTRIES.map((e, i) => ({ e, i })).filter(({ e }) => theme === 'all' || e.theme === theme);
  const current = ENTRIES[chosen];
  const before = ENTRIES.slice(0, chosen).filter((e) => e.theme === current.theme).pop();
  // Years before 2000 share a compressed stretch of the axis.
  const pos = (y: number) => (y < 2000 ? ((y - 1910) / 90) * 22 : 24 + ((y - 2000) / 26) * 74);

  return (
    <DemoFrame>
      <Board>
        <Caption>From counting letters to models trained to reason. Press a dot or a title to read the entry; the stretch before 2000 is squeezed.</Caption>
        <div className="relative h-14" role="group" aria-label="Timeline">
          <div className="absolute inset-x-0 top-6 h-px" style={{ background: INK.axis }} />
          <div className="absolute top-3 h-6 w-px" style={{ left: '23%', background: INK.faint }} />
          {[1913, 1950, 2000, 2010, 2020].map((y) => (
            <span key={y} className="absolute top-9 -translate-x-1/2 text-[10px]" style={{ left: `${pos(y)}%`, color: INK.dim }}>
              {y}
            </span>
          ))}
          {ENTRIES.map((e, i) => {
            const on = theme === 'all' || e.theme === theme;
            const dup = ENTRIES.slice(0, i).filter((f) => f.year === e.year).length;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setChosen(i)}
                aria-label={`${e.year}: ${e.title}`}
                aria-pressed={i === chosen}
                className="absolute h-4 w-4 -translate-x-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ left: `${pos(e.year)}%`, top: 16 - dup * 10, background: on ? COLOUR[e.theme] : INK.faint, border: i === chosen ? `2px solid ${INK.picked}` : '2px solid transparent', opacity: on ? 1 : 0.5 }}
              />
            );
          })}
        </div>
        <div className="rounded p-3" style={{ background: INK.panel }}>
          <p className="text-xs" style={{ color: COLOUR[current.theme] }}>
            {current.year} · {THEME_NAME[current.theme]}
          </p>
          <p className="mt-1 font-semibold">{current.title}</p>
          <p className="mt-1 text-sm" style={{ color: INK.text }}>
            {current.what}
          </p>
          <p className="mt-2 text-xs" style={{ color: INK.dim }}>
            Source: {current.source}
          </p>
        </div>
        <ul className="grid gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2">
          {shown.map(({ e, i }) => (
            <li key={i}>
              <button type="button" onClick={() => setChosen(i)} className="text-left hover:underline focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ color: i === chosen ? INK.picked : INK.dim }}>
                <span style={{ color: COLOUR[e.theme] }}>{e.year}</span> {e.title}
              </button>
            </li>
          ))}
        </ul>
        <Key items={(['counting', 'architecture', 'scale', 'training'] as Theme[]).map((t) => [COLOUR[t], THEME_NAME[t]] as const)} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Show" value={theme} onValueChange={setTheme} options={THEMES.map((t) => ({ value: t, label: t === 'all' ? 'Everything' : THEME_NAME[t][0].toUpperCase() + THEME_NAME[t].slice(1) }))} />
        <DemoCallout>
          {before
            ? `${current.title} (${current.year}) came ${current.year - before.year === 0 ? 'the same year as' : `${current.year - before.year} years after`} the previous step in ${THEME_NAME[current.theme]}, ${before.title.toLowerCase()} (${before.year}).`
            : `${current.title} (${current.year}) is the first step in ${THEME_NAME[current.theme]} on this list.`}{' '}
          {current.year < 2000
            ? 'The idea that predicting text measures how much you know about it is older than computers that could do it well.'
            : current.year >= 2022
              ? 'Steps this recent are still being judged; which of them matter most is not yet settled.'
              : 'Each step here was published openly, which is how others could build on it.'}
        </DemoCallout>
        <DemoNote>
          A short list, chosen for this module’s story, and not a ranking of people or companies; many other groups and papers contributed to each step. It stops at January 2025, since later releases are too recent to judge.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
