import React from 'react';
import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MeasureTheoryPageLayout } from '@/components/MeasureTheory/MeasureTheoryPageLayout';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {}, prefetch: () => {} }), usePathname: () => '/measure-theory/lp-spaces', useSearchParams: () => new URLSearchParams() }));

it('keeps each section a direct child of the lesson, so that a shared link can find its demo', () => {
  const { container } = render(<TooltipProvider><MeasureTheoryPageLayout slug="lp-spaces"><section>one</section><section>two</section></MeasureTheoryPageLayout></TooltipProvider>);
  expect(container.querySelectorAll('[data-lesson-content] > section')).toHaveLength(2);
});
