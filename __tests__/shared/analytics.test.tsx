import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { isDemoInteraction } from '@/lib/analytics';
import { ModulePageLayout } from '@/components/shared/ModulePageLayout';
import { TooltipProvider } from '@/components/ui/tooltip';

const track = vi.hoisted(() => vi.fn());
vi.mock('@vercel/analytics', () => ({ track }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/fractals/mandelbrot',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('@/lib/feature-flags', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/feature-flags')>()),
  isAudioNarrationEnabled: () => false,
}));

describe('isDemoInteraction', () => {
  function element(html: string, selector: string) {
    const root = document.createElement('div');
    root.innerHTML = html;
    return root.querySelector(selector);
  }

  it('counts demo controls', () => {
    expect(isDemoInteraction(element('<canvas></canvas>', 'canvas'))).toBe(true);
    expect(isDemoInteraction(element('<input type="range">', 'input'))).toBe(true);
    expect(isDemoInteraction(element('<button><span>Run</span></button>', 'span'))).toBe(true);
    expect(isDemoInteraction(element('<span role="slider"></span>', '[role="slider"]'))).toBe(true);
  });

  it('ignores prose and links', () => {
    expect(isDemoInteraction(element('<p>Some text</p>', 'p'))).toBe(false);
    expect(isDemoInteraction(element('<a href="/x"><svg></svg></a>', 'svg'))).toBe(false);
    expect(isDemoInteraction(null)).toBe(false);
  });

  it('ignores disclosures and decorative icons, but not icons on buttons', () => {
    expect(
      isDemoInteraction(element('<details><summary>Go deeper <svg class="lucide"></svg></summary></details>', 'svg')),
    ).toBe(false);
    expect(isDemoInteraction(element('<p><svg class="lucide"><path></path></svg> Note</p>', 'path'))).toBe(false);
    expect(isDemoInteraction(element('<button><svg class="lucide"></svg></button>', 'svg'))).toBe(true);
    expect(isDemoInteraction(element('<svg class="chart"><circle></circle></svg>', 'circle'))).toBe(true);
  });
});

describe('ModulePageLayout demo tracking', () => {
  const page = { slug: 'mandelbrot', title: 'Mandelbrot', shortTitle: 'M', description: 'd', demoCount: 1 };

  beforeEach(() => track.mockClear());
  afterEach(cleanup);

  function renderLesson() {
    render(
      <TooltipProvider>
        <ModulePageLayout
          slug="mandelbrot"
          moduleConfig={{ name: 'Fractals', route: '/fractals', accentColor: 'purple' }}
          getPageInfo={() => page}
          getPreviousPage={() => null}
          getNextPage={() => null}
        >
          <p>Explanation</p>
          <button type="button">Zoom</button>
        </ModulePageLayout>
      </TooltipProvider>,
    );
  }

  it('sends one event per visit, with only the module and lesson', () => {
    renderLesson();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Zoom' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Zoom' }));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('Demo Interaction', { module: 'fractals', lesson: 'mandelbrot' });
  });

  it('ignores reading and tabbing through the page', () => {
    renderLesson();
    fireEvent.pointerDown(screen.getByText('Explanation'));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Zoom' }), { key: 'Tab' });
    expect(track).not.toHaveBeenCalled();
  });
});
