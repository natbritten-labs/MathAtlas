import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Color themes for UI components
 * Simplified: neutral backgrounds with colored accent borders
 */
const colorThemes = {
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
  orange: {
    accent: 'border-l-orange-500 dark:border-l-orange-400',
    border: 'border-border',
    title: 'text-module',
  },
  teal: {
    accent: 'border-l-teal-500 dark:border-l-teal-400',
    border: 'border-border',
    title: 'text-teal-700 dark:text-teal-300',
  },
  rose: {
    accent: 'border-l-rose-500 dark:border-l-rose-400',
    border: 'border-border',
    title: 'text-rose-700 dark:text-rose-300',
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
 * Neutral background with colored left accent bar
 */
export function PageHeader({ title, children, theme = 'blue', className }: PageHeaderProps) {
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
 * Clean typography, no background
 */
export function SectionHeader({ title, description, theme = 'blue', className }: SectionHeaderProps) {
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

interface InfoCardProps {
  title?: string;
  children: React.ReactNode;
  theme?: ColorTheme;
  variant?: 'default' | 'strong';
  className?: string;
}

/**
 * InfoCard - General information card
 * Neutral background with colored left accent bar
 */
export function InfoCard({
  title,
  children,
  theme = 'blue',
  variant = 'default',
  className,
}: InfoCardProps) {
  const colors = colorThemes[theme];
  const accentWidth = variant === 'strong' ? 'border-l-4' : 'border-l-2';

  return (
    <div className={cn('bg-card rounded-lg p-5 border', accentWidth, colors.border, colors.accent, className)}>
      {title && <div className={cn('font-semibold mb-2', colors.title)}>{title}</div>}
      <div className="text-foreground/80">{children}</div>
    </div>
  );
}

interface FormulaBoxProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * FormulaBox - Centered box for displaying mathematical formulas
 */
export function FormulaBox({ children, className }: FormulaBoxProps) {
  return (
    <div
      className={cn(
        'bg-secondary rounded-lg p-4 mt-3 font-mono text-center',
        className
      )}
    >
      <div className="text-xl text-foreground">{children}</div>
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
 * Neutral background with colored accent bar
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

interface GridCardProps {
  title: string;
  children: React.ReactNode;
  theme?: ColorTheme;
  className?: string;
}

/**
 * GridCard - Small card for grid layouts
 * Compact version with accent bar
 */
export function GridCard({ title, children, theme = 'blue', className }: GridCardProps) {
  const colors = colorThemes[theme];
  return (
    <div className={cn('bg-card p-4 rounded-lg border border-l-2', colors.border, colors.accent, className)}>
      <div className={cn('font-semibold mb-1 text-sm', colors.title)}>{title}</div>
      <div className="text-xs text-muted-foreground">{children}</div>
    </div>
  );
}

interface HighlightBoxProps {
  children: React.ReactNode;
  theme?: ColorTheme;
  variant?: 'default' | 'strong';
  className?: string;
}

/**
 * HighlightBox - Callout box for key information
 * Subtle background with accent bar
 */
export function HighlightBox({
  children,
  theme = 'green',
  variant = 'default',
  className,
}: HighlightBoxProps) {
  const colors = colorThemes[theme];
  const accentWidth = variant === 'strong' ? 'border-l-4' : 'border-l-2';

  return (
    <div
      className={cn(
        'bg-muted/50 rounded-lg p-5 my-4 border',
        accentWidth,
        colors.border,
        colors.accent,
        className
      )}
    >
      <div className="text-foreground/80">{children}</div>
    </div>
  );
}
