import Link from 'next/link';
import type { Metadata } from 'next';
import { SOURCE_URL, YOUTUBE_URL } from '@/lib/site-url';
import { FeedbackLinks, SuggestionButton } from '@/components/shared/FeedbackDialog';
import { pageShareMetadata, SITE_DESCRIPTION } from '@/lib/share/metadata';

const TITLE = 'What is MathAtlas?';

export const metadata: Metadata = {
  title: TITLE,
  description: SITE_DESCRIPTION,
  ...pageShareMetadata({ title: TITLE, description: SITE_DESCRIPTION, path: '/about' }),
};

export default function AboutPage() {
  return (
    <main className="flex min-h-screen flex-col bg-background px-4 py-10 text-foreground">
      <div className="mx-auto w-full max-w-2xl flex-1">
        <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
          ← MathAtlas
        </Link>
        <h1 className="mb-8 mt-12 text-4xl font-bold tracking-tight sm:mt-20 sm:text-5xl">{TITLE}</h1>
        <div className="space-y-5 text-lg leading-relaxed text-foreground/85">
          <p>
            MathAtlas aims to be a math museum for the web: a place to explore ideas through interactive demos, with
            visuals to play with and audio to guide you.
          </p>
          <p>
            I&apos;m{' '}
            <a href="https://github.com/nbritten" className="text-foreground underline underline-offset-4">
              Nat Britten
            </a>
            , and I made it. Some of the topics, like physics and algebra, I know deeply. Others I don&apos;t, and I built
            those the way I would have found useful for learning them.
          </p>
          <p>
            The demos are created with the help of Claude Opus 5.5. The audio is my voice, read by an AI model trained on
            recordings of me.
          </p>
          <p>
            Some of the ideas are also short animations on{' '}
            <a href={YOUTUBE_URL} className="text-foreground underline underline-offset-4">
              YouTube
            </a>
            .
          </p>
          <p>
            If you&apos;d like to contribute, <SuggestionButton /> or read{' '}
            <a href={`${SOURCE_URL}/blob/main/CONTRIBUTING.md`} className="text-foreground underline underline-offset-4">
              CONTRIBUTING.md
            </a>{' '}
            on GitHub.
          </p>
        </div>
      </div>
      <p className="pt-16 text-center text-xs text-muted-foreground">
        <Link href="/great-problems" className="inline-block py-3 underline-offset-4 hover:text-foreground hover:underline">
          Great Problems: what is solved and what is open
        </Link>
      </p>
      <FeedbackLinks className="pb-32 pt-2 sm:pb-20" />
    </main>
  );
}
