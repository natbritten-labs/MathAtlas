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

/** Written by Nat. One string per paragraph. */
const PARAGRAPHS = [
  '[Your first paragraph goes here. A few sentences on what MathAtlas is.]',
  '[A second one, if you want it. Why you made it, or who it is for.]',
];

export default function AboutPage() {
  return (
    <main className="flex min-h-screen flex-col bg-background px-4 py-10 text-foreground">
      <div className="mx-auto w-full max-w-2xl flex-1">
        <Link href="/" className="text-sm text-primary underline-offset-4 hover:underline">
          ← MathAtlas
        </Link>
        <h1 className="mb-8 mt-12 text-4xl font-bold tracking-tight sm:mt-20 sm:text-5xl">{TITLE}</h1>
        <div className="space-y-5 text-lg leading-relaxed text-foreground/85">
          {PARAGRAPHS.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
      <FeedbackLinks className="pb-32 pt-16 sm:pb-20" />
    </main>
  );
}
