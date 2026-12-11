import Link from 'next/link';
import type { Metadata } from 'next';
import { THE_CUBE_PAGES } from '@/lib/the-cube-config';
import { Home } from 'lucide-react';

export const metadata: Metadata = {
  title: 'The Cube -- A Secret Page | MathAtlas',
  description:
    "You found the secret page! Interactive visualization of how Rubik's Cube demonstrates mathematical group theory.",
  alternates: { canonical: '/the-cube' },
};

export default function TheCubeOverview() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <Link
          href="/"
          className="inline-flex items-center gap-2 mb-8 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <Home className="w-4 h-4" />
          <span className="text-sm">All Modules</span>
        </Link>

        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-blue-600 dark:text-blue-400 mb-4">
            The Cube -- A Secret Page
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl">
            You found the hidden original! Discover how the Rubik&apos;s Cube demonstrates group theory through interactive visualizations.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 animate-fade-in">
          {THE_CUBE_PAGES.map((page) => (
            <Link
              key={page.slug}
              href={`/the-cube/${page.slug}`}
              className="group flex flex-col p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md transition-all duration-200 hover:scale-[1.03]"
            >
              <h3 className="font-semibold text-sm text-gray-900 dark:text-white mb-1.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {page.title}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-xs leading-snug mb-3 line-clamp-2">
                {page.description}
              </p>
              <div className="mt-auto text-[10px] text-gray-400 dark:text-gray-500 font-mono">
                {page.demoCount} demos
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 p-5 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Bonus: Instant Cube Solver
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
            Need to solve a scrambled Rubik&apos;s Cube? Try our instant solver that works offline.
          </p>
          <Link
            href="/solve"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Open Cube Solver
          </Link>
        </div>
      </div>
    </div>
  );
}
