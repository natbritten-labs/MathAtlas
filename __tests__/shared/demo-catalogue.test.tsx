import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DemoSlot } from '@/components/shared/DemoSlot';
import { embedInfo } from '@/lib/share/embeds';
import ids from '@/lib/generated-embeds/ids.json';
import { loaders } from '@/lib/generated-embeds/loaders';
import { MATH_MODULES } from '@/lib/modules';

afterEach(cleanup);

it('offers standalone embeds for every lesson with demos, including custom explorers', async () => {
  const lessonKeys = new Set(ids.map((id) => id.split('--').slice(0, 2).join('/')));
  const readingOnly = new Set(['fractals/intro', 'tda/applications', 'measure-theory/measurable-functions']);
  for (const subject of MATH_MODULES) {
    for (const lesson of subject.pages) {
      const key = subject.id + '/' + lesson.slug;
      if (!readingOnly.has(key)) expect(lessonKeys.has(key), key).toBe(true);
    }
  }
  expect(ids).toContain('the-cube--basics--identity-demo');
  expect(ids).toContain('quantum--bloch-sphere--interactive-bloch-sphere');
  expect(ids).toContain('supply-and-demand--supply--staircase');
  const registered = new Set(['linear-algebra--markov-and-pagerank--rank-the-atlas']);
  for (const load of Object.values(loaders)) {
    const { models } = await load();
    for (const id of Object.keys(models)) registered.add(id);
  }
  expect(registered).toEqual(new Set(ids));
}, 30000);

it('offers a default-state snippet without irrelevant settings on custom demos', () => {
  const id = 'fractals--cellular-automata--game-of-life';
  expect(ids).toContain(id);
  expect(embedInfo(id).lesson).toBe('cellular-automata');
  render(
    <DemoSlot id={id}>
      <canvas />
    </DemoSlot>,
  );
  const dialog = screen.getByRole<HTMLDialogElement>('dialog', { hidden: true });
  dialog.showModal = () => {
    dialog.open = true;
  };
  fireEvent.click(screen.getByText('Embed'));
  expect(screen.getByLabelText<HTMLTextAreaElement>('Embed code').value).toContain('/embed/' + id + '?theme=auto');
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('loads the selected component with the props from its own lesson', async () => {
  const { models } = await loaders['supply-and-demand']();
  for (const side of ['supply', 'demand']) {
    const { default: Staircase } = await models[`supply-and-demand--${side}--staircase`]();
    expect(renderToStaticMarkup(<Staircase />)).toContain(side === 'supply' ? 'supplied' : 'demanded');
  }
});
