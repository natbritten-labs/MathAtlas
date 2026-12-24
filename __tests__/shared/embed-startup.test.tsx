import { cleanup, render } from '@testing-library/react';
import { Analytics } from '@vercel/analytics/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Viewer } from '@/app/embed/[id]/Viewer';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.head.querySelectorAll('script[data-sdkn]').forEach((script) => script.remove());
});

it('queues the initial iframe view when Analytics mounts after the viewer', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal('parent', {});
  vi.stubGlobal('va', undefined);
  const queue: unknown[][] = [];
  vi.stubGlobal('vaq', queue);
  render(
    <>
      <Viewer id="riemann-sums"><canvas /></Viewer>
      <Analytics />
    </>,
  );
  await vi.waitFor(() => {
    const events = queue.filter(([type]) => type === 'event');
    expect(events).toHaveLength(1);
    expect(events[0][1]).toMatchObject({ name: 'Embed View', data: { demo: 'riemann-sums' } });
  });
});
