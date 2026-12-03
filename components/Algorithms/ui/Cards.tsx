import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Color themes for Algorithms UI components
 * Includes indigo as primary theme color
 */
const colorThemes = {
  indigo: {
    accent: 'border-l-indigo-500 dark:border-l-indigo-400',
    border: 'border-border',
    title: 'text-module',
  },
  emerald: {
    accent: 'border-l-emerald-500 dark:border-l-emerald-400',
    border: 'border-border',
    title: 'text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    accent: 'border-l-amber-500 dark:border-l-amber-400',
    border: 'border-border',
    title: 'text-amber-700 dark:text-amber-300',
  },
  cyan: {
    accent: 'border-l-cyan-500 dark:border-l-cyan-400',
    border: 'border-border',
    title: 'text-cyan-700 dark:text-cyan-300',
  },
  violet: {
    accent: 'border-l-violet-500 dark:border-l-violet-400',
    border: 'border-border',
    title: 'text-violet-700 dark:text-violet-300',
  },
  rose: {
    accent: 'border-l-rose-500 dark:border-l-rose-400',
    border: 'border-border',
    title: 'text-rose-700 dark:text-rose-300',
  },
  orange: {
    accent: 'border-l-orange-500 dark:border-l-orange-400',
    border: 'border-border',
    title: 'text-orange-700 dark:text-orange-300',
  },
  fuchsia: {
    accent: 'border-l-fuchsia-500 dark:border-l-fuchsia-400',
    border: 'border-border',
    title: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  teal: {
    accent: 'border-l-teal-500 dark:border-l-teal-400',
    border: 'border-border',
    title: 'text-teal-700 dark:text-teal-300',
  },
  blue: {
    accent: 'border-l-blue-500 dark:border-l-blue-400',
    border: 'border-border',
    title: 'text-blue-700 dark:text-blue-300',
  },
  purple: {
    accent: 'border-l-purple-500 dark:border-l-purple-400',
    border: 'border-border',
    title: 'text-purple-700 dark:text-purple-300',
  },
  green: {
    accent: 'border-l-green-500 dark:border-l-green-400',
    border: 'border-border',
    title: 'text-green-700 dark:text-green-300',
  },
} as const;

type ColorTheme = keyof typeof colorThemes;

interface PageHeaderProps {
  title: string;
  children: React.ReactNode;
  theme?: ColorTheme;
  className?: string;
}

/**
 * PageHeader - Clean header for page introductions
 */
export function PageHeader({ title, children, theme = 'indigo', className }: PageHeaderProps) {
  const colors = colorThemes[theme];
  return (
    <section className="prose dark:prose-invert max-w-none mb-12">
      <div
        className={cn(
          'bg-card rounded-lg p-8 border border-l-4',
          colors.border,
          colors.accent,
          className
        )}
      >
        <h1 className={cn('text-3xl font-bold mb-4', colors.title)}>{title}</h1>
        <div className="text-foreground/80 leading-relaxed space-y-4">
          {children}
        </div>
      </div>
    </section>
  );
}

interface SectionHeaderProps {
  title: string;
  description?: React.ReactNode;
  theme?: ColorTheme;
  className?: string;
}

/**
 * SectionHeader - Minimal header introducing a demo or section
 */
export function SectionHeader({
  title,
  description,
  theme = 'indigo',
  className,
}: SectionHeaderProps) {
  const colors = colorThemes[theme];
  return (
    <div className={cn('mb-4', className)}>
      <h3 className={cn('text-xl font-semibold mb-2', colors.title)}>{title}</h3>
      {description && (
        <div className="text-sm text-muted-foreground">{description}</div>
      )}
    </div>
  );
}

interface SummaryCardProps {
  title: string;
  children: React.ReactNode;
  theme?: ColorTheme;
  className?: string;
}

/**
 * SummaryCard - Summary section at end of page
 */
export function SummaryCard({ title, children, theme = 'green', className }: SummaryCardProps) {
  const colors = colorThemes[theme];
  return (
    <section className="mt-16">
      <div
        className={cn(
          'bg-card rounded-lg p-8 border border-l-4',
          colors.border,
          colors.accent,
          className
        )}
      >
        <h3 className={cn('text-2xl font-semibold mb-4', colors.title)}>{title}</h3>
        <div className="space-y-3 text-foreground/80">{children}</div>
      </div>
    </section>
  );
}
