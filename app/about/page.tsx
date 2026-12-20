import Link from 'next/link';
import type { Metadata } from 'next';
import { FeedbackLinks } from '@/components/shared/FeedbackDialog';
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
            It is created by{' '}
            <a href="https://github.com/natbritten" className="text-foreground underline underline-offset-4">
              Nat Britten
            </a>
            . Some of the topics, like physics and algebra, he knows deeply. Others he doesn&apos;t, and those are built
            in the way he would have found useful for learning them.
          </p>
          <p>The demos are created with the help of Claude Opus 5.5, and the audio with ElevenLabs.</p>
        </div>
      </div>
      <FeedbackLinks className="pb-32 pt-16 sm:pb-20" />
    </main>
  );
}
