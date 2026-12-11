import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { ModulePageLayout } from '@/components/shared/ModulePageLayout';
import { TooltipProvider } from '@/components/ui/tooltip';

vi.mock('next/navigation', () => ({
  usePathname: () => '/fractals/mandelbrot',
  useRouter: () => ({ push: vi.fn() }),
}));
// The player is not under test here, only the transcript link above the lesson.
vi.mock('@/components/shared/AudioPlayer', () => ({ AudioPlayer: () => null }));

const page = { slug: 'mandelbrot', title: 'Mandelbrot', shortTitle: 'M', description: 'd', demoCount: 1 };

function renderLesson() {
  return render(
    <TooltipProvider>
      <ModulePageLayout
        slug="mandelbrot"
        moduleConfig={{ name: 'Fractals', route: '/fractals', accentColor: 'purple' }}
        getPageInfo={() => page}
        getPreviousPage={() => null}
        getNextPage={() => null}
      >
        <p>Explanation</p>
      </ModulePageLayout>
    </TooltipProvider>,
  );
}

function transcriptLink() {
  return screen.getByText('Read the audio guide transcript').closest('button') as HTMLButtonElement;
}

describe('ModulePageLayout transcript link', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('keeps the line for the transcript link while the audio check runs', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    renderLesson();
    expect(transcriptLink().closest('.invisible')).not.toBeNull();
  });

  it('shows the link in the same place once the audio is found', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true })));
    renderLesson();
    await waitFor(() => expect(transcriptLink().closest('.invisible')).toBeNull());
  });

  it('leaves the link hidden when there is no audio', async () => {
    const fetch = vi.fn(() => Promise.resolve({ ok: false }));
    vi.stubGlobal('fetch', fetch);
    renderLesson();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(transcriptLink().closest('.invisible')).not.toBeNull();
  });
});
