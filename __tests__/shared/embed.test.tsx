import { existsSync } from 'node:fs';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { signature } from '@/lib/share/demo';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { embeds, isEmbedId } from '@/lib/share/embeds';
import { models } from '@/app/embed/[id]/models';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

function Model() {
  const [n, set] = useState(4);
  return (
    <DemoFrame embedId="riemann-sums">
      <DemoControls>
        <LabeledSlider label="Count" min={1} max={12} value={n} onValueChange={set} />
        <input defaultValue="private text" />
      </DemoControls>
    </DemoFrame>
  );
}

it('only exposes registered models', () => {
  expect(Object.keys(models).sort()).toEqual(Object.keys(embeds).sort());
  for (const { module: subject, lesson } of Object.values(embeds)) {
    expect(existsSync(`app/${subject}/${lesson}/page.tsx`)).toBe(true);
  }
  for (const id of ['constructor', '__proto__', '../admin', '']) expect(isEmbedId(id)).toBe(false);
});

it('copies a configurable snippet and restores only matching bounded settings without lesson UI', async () => {
  const writeText = vi.fn();
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(
    <div data-lesson-content>
      <section>
        <Model />
      </section>
    </div>,
  );
  const dialog = screen.getByRole<HTMLDialogElement>('dialog', { hidden: true });
  dialog.showModal = () => {
    dialog.open = true;
  };
  fireEvent.change(screen.getByRole('slider'), { target: { value: '9' } });
  fireEvent.click(await screen.findByRole('button', { name: 'Embed' }));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'light' } });
  fireEvent.click(screen.getByLabelText('Show controls'));
  fireEvent.click(screen.getByLabelText('Use current settings'));
  expect(screen.getByLabelText<HTMLTextAreaElement>('Embed code').value).not.toContain('#demo');
  fireEvent.click(screen.getByLabelText('Use current settings'));
  fireEvent.click(screen.getByText('Copy embed code'));
  await screen.findByText('Code copied');
  const snippet = writeText.mock.calls[0][0];
  expect(snippet).not.toMatch(/private text|preview=/);
  const frame = new DOMParser().parseFromString(snippet, 'text/html').querySelector('iframe')!;
  const url = new URL(frame.src);
  expect(url.pathname + url.search).toBe('/embed/riemann-sums?theme=light&controls=0');
  expect(url.hash).toMatch(/^#demo=1\.0\.[a-z0-9]+:9$/);
  cleanup();
  history.replaceState(null, '', url.pathname + url.hash);
  render(
    <div data-embed-view="riemann-sums">
      <Model />
    </div>,
  );
  await waitFor(() => expect(screen.getByRole<HTMLInputElement>('slider').value).toBe('9'));
  expect(screen.queryByText('Share settings')).toBeNull();
  expect(screen.queryByText('Embed')).toBeNull();
});

it('ignores out-of-bounds settings from an untrusted host', async () => {
  history.replaceState(null, '', '/embed/riemann-sums#demo=1.0.' + signature(['slider:Count']) + ':1000');
  render(
    <div data-embed-view="riemann-sums">
      <Model />
    </div>,
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
  expect(screen.getByRole<HTMLInputElement>('slider').value).toBe('4');
});
