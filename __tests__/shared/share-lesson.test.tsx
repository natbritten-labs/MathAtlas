import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

const page = { slug: 'mandelbrot', title: 'The Mandelbrot set', shortTitle: 'M', description: 'd', demoCount: 1 };
const LESSON_URL = 'https://mathatlas.app/fractals/mandelbrot';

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
        <button type="button">Zoom</button>
      </ModulePageLayout>
    </TooltipProvider>,
  );
}

async function clickShare() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Share this lesson' }));
  });
}

function stubNavigator(fields: { share?: unknown; clipboard?: unknown }) {
  for (const [key, value] of Object.entries(fields)) {
    Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
  }
}

describe('ShareLessonButton', () => {
  beforeEach(() => {
    track.mockClear();
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    window.history.replaceState(null, '', '/fractals/mandelbrot?zoom=2#demo');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    stubNavigator({ share: undefined, clipboard: undefined });
  });

  it('opens the share sheet with the title and canonical URL, and records one share', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn();
    stubNavigator({ share, clipboard: { writeText } });
    renderLesson();

    await clickShare();

    expect(share).toHaveBeenCalledWith({ title: 'The Mandelbrot set', url: LESSON_URL });
    expect(writeText).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('Lesson Share', { module: 'fractals', lesson: 'mandelbrot' });
  });

  it('records nothing when the share sheet is cancelled', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('Share canceled', 'AbortError'));
    const writeText = vi.fn();
    stubNavigator({ share, clipboard: { writeText } });
    renderLesson();

    await clickShare();

    expect(share).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('copies the link and announces it when there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share: undefined, clipboard: { writeText } });
    renderLesson();

    await clickShare();

    expect(writeText).toHaveBeenCalledWith(LESSON_URL);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    await waitFor(() => expect(status).toHaveTextContent('Link copied'));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('Lesson Share', { module: 'fractals', lesson: 'mandelbrot' });
  });

  it('says so, and records nothing, when the clipboard refuses', async () => {
    const writeText = vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
    stubNavigator({ share: undefined, clipboard: { writeText } });
    renderLesson();

    await clickShare();

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Couldn’t copy link'));
    expect(track).not.toHaveBeenCalled();
  });

  it('uses the configured site URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.org/');
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share: undefined, clipboard: { writeText } });
    renderLesson();

    await clickShare();

    expect(writeText).toHaveBeenCalledWith('https://example.org/fractals/mandelbrot');
  });

  it('does not count as a demo interaction', async () => {
    stubNavigator({ share: undefined, clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    renderLesson();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Share this lesson' }));
    await clickShare();

    expect(track).not.toHaveBeenCalledWith('Demo Interaction', expect.anything());
  });
});
