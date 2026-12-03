import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { AccentColor } from './ModulePageLayout';
import { MathText } from './MathText';

interface DeepDiveProps {
  title: string;
  accentColor: AccentColor;
  children: React.ReactNode;
}

/**
 * "Go deeper" drawer for the theory behind a demo. Collapsed by default so
 * the demos and audio guide lead the page; a native <details> keeps the text
 * in the DOM for search engines and find-in-page.
 */
export function DeepDive({ title, accentColor, children }: DeepDiveProps) {
  return (
    <details
      data-accent={accentColor}
      className="group mt-6 rounded-lg border bg-card transition-colors open:border-primary/30 hover:border-primary/30"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-5 py-3 text-sm font-medium text-module outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" />
        <span className="text-muted-foreground">Go deeper:</span>
        <span>
          <MathText>{title}</MathText>
        </span>
      </summary>
      <div className="space-y-3 px-5 pb-5 text-card-foreground/80">{children}</div>
    </details>
  );
}
