import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Color themes for Number Theory UI components
 * Includes amber as primary theme color
 */
const colorThemes = {
  amber: {
    accent: 'border-l-amber-500 dark:border-l-amber-400',
    border: 'border-border',
    title: 'text-module',
  },
  yellow: {
    accent: 'border-l-yellow-500 dark:border-l-yellow-400',
    border: 'border-border',
    title: 'text-yellow-700 dark:text-yellow-300',
  },
  green: {
    accent: 'border-l-green-500 dark:border-l-green-400',
    border: 'border-border',
    title: 'text-green-700 dark:text-green-300',
  },
  blue: {
    accent: 'border-l-blue-500 dark:border-l-blue-400',
    border: 'border-border',
    title: 'text-blue-700 dark:text-blue-300',
  },
  orange: {
    accent: 'border-l-orange-500 dark:border-l-orange-400',
    border: 'border-border',
    title: 'text-orange-700 dark:text-orange-300',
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
export function PageHeader({ title, children, theme = 'amber', className }: PageHeaderProps) {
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
export function SectionHeader({ title, description, theme = 'amber', className }: SectionHeaderProps) {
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
