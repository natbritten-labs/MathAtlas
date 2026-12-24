import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { track } from '@vercel/analytics';
import { Viewer } from '@/app/embed/[id]/Viewer';
import { EmbedDialog } from '@/components/shared/EmbedDialog';
import { isDemoInteraction } from '@/lib/analytics';

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }));
const demo = 'fractals--mandelbrot--mandelbrot-explorer';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

it('counts actual opens and successful copies without capturing settings or counting demo interactions', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(new Error('blocked')).mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(<EmbedDialog id={demo} snapshot={() => '#demo=1.0.test:9'} />);
  const dialog = screen.getByRole<HTMLDialogElement>('dialog', { hidden: true });
  dialog.showModal = () => { dialog.open = true; };
  expect(track).not.toHaveBeenCalled();
  const open = screen.getByRole('button', { name: 'Embed' });
  expect(isDemoInteraction(open)).toBe(false);
  fireEvent.click(open);
  const copy = screen.getByText('Copy embed code');
  expect(isDemoInteraction(copy)).toBe(false);
  fireEvent.click(copy);
  await screen.findByText('Select and copy the code above');
  expect(vi.mocked(track).mock.calls).toEqual([['Embed Dialog Opened', { demo }]]);
  fireEvent.click(copy);
  await screen.findByText('Code copied');
  expect(vi.mocked(track).mock.calls).toEqual([
    ['Embed Dialog Opened', { demo }],
    ['Embed Code Copied', { demo }],
  ]);
});

function visit(framed: boolean, query = '', referrer = '') {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  if (framed) vi.stubGlobal('parent', {});
  vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer);
  history.replaceState(null, '', '/embed/' + demo + query);
  render(<StrictMode><Viewer id={demo}><canvas /></Viewer></StrictMode>);
  fireEvent.click(screen.getByRole('link', { name: 'Explore the full lesson' }));
}

it('attributes one view and the lesson click to the hostname only', () => {
  visit(true, '?theme=light', 'https://math.example.edu/private/class?student=123');
  const props = { demo, host: 'math.example.edu' };
  expect(vi.mocked(track).mock.calls).toEqual([['Embed View', props], ['Embed Lesson Clicked', props]]);
});

it('keeps unattributed embeds in the same totals', () => {
  visit(true);
  expect(track).toHaveBeenCalledWith('Embed Lesson Clicked', { demo, host: 'unknown' });
});

it('excludes dialog previews from both metrics', () => {
  visit(true, '?preview=1');
  expect(track).not.toHaveBeenCalled();
});

it('excludes standalone visits from both metrics', () => {
  visit(false);
  expect(track).not.toHaveBeenCalled();
});
