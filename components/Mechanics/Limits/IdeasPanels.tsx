'use client';

import React from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoNote } from '@/components/shared/DemoControls';
import { GAVE_WAY, type Idea, OPEN, SURVIVED } from '@/lib/mechanics/limits';
import { getMechanicsPageInfo } from '@/lib/classical-mechanics-config';
import { INK } from '../shared/canvas';
import { LINK } from './shared';

/** The lesson of this module with this slug, as a link. */
export function LessonLink({ slug }: { slug: string }) {
  return (
    <Link href={`/classical-mechanics/${slug}`} className={LINK}>
      {getMechanicsPageInfo(slug)?.shortTitle ?? slug}
    </Link>
  );
}

function Column({ title, colour, ideas }: { title: string; colour: string; ideas: Idea[] }) {
  return (
    <div className="rounded-lg border p-4">
      <h4 className="mb-3 text-sm font-semibold" style={{ color: colour }}>
        {title}
      </h4>
      <ul className="space-y-4">
        {ideas.map((idea) => (
          <li key={idea.idea} className="border-l-2 pl-3" style={{ borderColor: colour }}>
            <div className="text-sm font-medium">{idea.idea}</div>
            <div className="text-sm text-muted-foreground">{idea.fate}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              Met in <LessonLink slug={idea.lesson} />; lives on in{' '}
              <Link href={idea.elsewhere.route} className={LINK}>
                {idea.elsewhere.name}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ideas that turned out to be approximations beside ideas that became the foundations. */
export function SurvivedPanel() {
  return (
    <DemoControls className="border-t-0">
      <div className="grid gap-4 md:grid-cols-2">
        <Column title="Turned out to be approximations" colour={INK.force} ideas={GAVE_WAY} />
        <Column title="Survived, and became the foundations" colour={INK.conserved} ideas={SURVIVED} />
      </div>
      <DemoCallout>
        The left-hand column is what Newton’s mechanics says the world is made of. The right-hand column is how it reasons. Two revolutions
        replaced the first and kept the second.
      </DemoCallout>
    </DemoControls>
  );
}

/** Questions that need no quantum mechanics and no (or almost no) relativity. */
export function OpenPanel() {
  return (
    <DemoControls className="border-t-0">
      <div className="grid gap-4 sm:grid-cols-2">
        {OPEN.map((question) => (
          <div key={question.title} className="rounded-lg border p-4">
            <h4 className="mb-1 text-sm font-semibold text-module">{question.title}</h4>
            <p className="text-sm text-muted-foreground">{question.text}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Starts from <LessonLink slug={question.lesson} />.
              {question.elsewhere && (
                <>
                  {' '}
                  See also:{' '}
                  <Link href={question.elsewhere.route} className={LINK}>
                    {question.elsewhere.name}
                  </Link>
                  .
                </>
              )}{' '}
              Source:{' '}
              <a href={question.source} className={LINK} target="_blank" rel="noopener noreferrer">
                {question.sourceName}
              </a>
            </p>
          </div>
        ))}
      </div>
      <DemoNote>
        A short list, not a complete one. In each case the laws are known and classical; what is missing is the ability to say what follows
        from them.
      </DemoNote>
    </DemoControls>
  );
}
