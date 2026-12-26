import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LanguageModelsPageLayout } from '@/components/LanguageModels/LanguageModelsPageLayout';
import { Closing, Drawer, LINK, Opening, Part, Prose } from '@/components/LanguageModels/shared/Part';
import { Bookshelf } from '@/components/LanguageModels/Data/Bookshelf';
import { QualityFilter } from '@/components/LanguageModels/Data/QualityFilter';
import { MemorisationProbe } from '@/components/LanguageModels/Data/MemorisationProbe';

export const metadata: Metadata = {
  title: 'Where the Data Comes From | How Language Models Work | MathAtlas',
  description:
    'Browse the 88 books a working language model learned from, filter invented web pages the way training data is cleaned, and test whether the model memorised its books. With a dated note on the copyright cases.',
};

export default function WhereTheDataComesFromPage() {
  return (
    <LanguageModelsPageLayout slug="where-the-data-comes-from">
      <Opening title="Where the Data Comes From">
        A language model knows nothing it was not shown. Everything it can do, and every habit it has, comes from the text it was trained on, so what goes into that text, and what is left out, is one of the biggest decisions in
        building one.
      </Opening>

      <Part
        title="What Our Model Read"
        intro="The complete library of the model in these demos: 88 public-domain books, plus three held back to test it."
        demo={<Bookshelf />}
        minHeight={560}
      >
        <Prose>
          Large models read far more, and far more mixed, text. Most begin with the web, usually through Common Crawl, a nonprofit that has archived billions of pages since 2008. To that they add books, scientific papers, program
          code from public repositories, encyclopedias, forum discussions and, increasingly, text written by other models. Most companies do not publish their exact mixtures. Open datasets let anyone see what such a mixture looks like:
          EleutherAI’s Pile (2020), the Allen Institute’s Dolma (2024) and Hugging Face’s FineWeb (2024) each run to hundreds of billions or trillions of tokens.
        </Prose>
      </Part>

      <Part
        title="Cleaning the Web"
        intro="Raw web text is mostly menus, banners, spam and copies. Set the filters and see what survives."
        demo={<QualityFilter />}
        minHeight={940}
      >
        <Prose>
          Filtering removes most of a crawl. When a team at Google built the C4 corpus from one month of Common Crawl in 2019, their rules reduced about 20 terabytes of text to 750 gigabytes. Duplicates matter especially: Katherine Lee and colleagues showed in
          2021 that removing repeated passages made models about ten times less likely to reproduce training text word for word, with the same or better accuracy. Every rule is a choice, and rules can remove some kinds of writing, dialects or topics more
          than others. A filter that scores text by how much it resembles a chosen ‘good’ source, as the last slider does, favours writing like that source.
        </Prose>
      </Part>

      <Part
        title="Learning or Remembering?"
        intro="Does the model recite its books, or has it learned how such books go? Compare its surprise on training text and on text it never saw, and see if it can continue a passage word for word."
        demo={<MemorisationProbe />}
        minHeight={900}
      >
        <Prose>
          Our model is too small to recite much. Large models can, especially for text repeated many times in their training data, such as famous openings, licences or widely copied articles. That has made training data a legal question.
          Whether training a model on copyrighted text is lawful has been argued in many courts, with different answers so far.
        </Prose>
        <Drawer title="The copyright cases, as of December 2026">
          <p>
            Two United States district judges ruled within days of each other in June 2025. In Bartz v. Anthropic, Judge William Alsup held that using books to train a model was fair use, and so was scanning books the company had bought,
            but that keeping a permanent library of pirated copies was not. The two sides then settled the piracy claims for $1.5 billion; the court gave final approval and entered judgment on 20 July 2026. In Kadrey v. Meta, Judge Vince
            Chhabria ruled for Meta on the record before him, and wrote that this did not make such training lawful in general.
          </p>
          <p>
            The first appeals court to rule on training was the Third Circuit, on 29 September 2026, in Thomson Reuters v. ROSS Intelligence. It held that copying Westlaw’s case summaries to train a competing legal search tool was not fair
            use. That tool found existing passages and wrote no new text, and the court set the generative cases apart. The New York Times’ suit against OpenAI and Microsoft, filed in December 2023, was awaiting a decision without a trial
            (summary judgment).
          </p>
          <p>
            In the European Union, the AI Act has required makers of general-purpose models, since August 2025, to have a copyright policy and to publish a summary of their training content. None of this is final: at the date above, no
            federal appeals court had decided whether training a model that writes text is fair use.
          </p>
        </Drawer>
      </Part>

      <Closing
        points={[
          'A model can only reflect what it was trained on; choosing the text is a central design decision.',
          'Large models train mostly on filtered web text, plus books, code and papers; exact mixtures are rarely published.',
          'Most of a raw web crawl is removed by filters, and every filter encodes a judgement about good text.',
          'Removing duplicates reduces word-for-word recall without making models less accurate.',
          'Small models learn the style of their books; large ones can also memorise passages, which raises privacy and copyright questions still being settled.',
        ]}
      >
        <Link href="/how-language-models-work/training-from-nothing" className={LINK}>Training from Nothing</Link> for the training loop, and <Link href="/how-language-models-work/what-nobody-knows-yet" className={LINK}>What Nobody
        Knows Yet</Link> for how training data can leak into tests.
      </Closing>
    </LanguageModelsPageLayout>
  );
}
