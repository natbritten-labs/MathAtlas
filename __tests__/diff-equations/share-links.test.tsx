import React from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';

/** Every demo that offers a share link must be able to make one, and the link must open again. */

type Load = () => Promise<Record<string, React.ComponentType>>;
// @ts-expect-error Vite replaces this call, but the project does not load Vite's types.
const modules: Record<string, Load> = import.meta.glob('../../components/DiffEquations/*/*Demo.tsx');
const copy = vi.fn();
const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

beforeAll(() => {
  const watcher = class {
    constructor(private callback: (entries: { isIntersecting: boolean; target: Element }[]) => void) {}
    observe(target: Element) { this.callback([{ isIntersecting: false, target }]); }
    unobserve() {}
    disconnect() {}
  };
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal('IntersectionObserver', watcher);
});
beforeEach(() => {
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: copy } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  history.replaceState(null, '', '/diff-equations/first-order');
});
afterEach(() => {
  cleanup();
  copy.mockReset();
});

const lesson = (Demo: React.ComponentType) => <div data-lesson-content=""><section><Demo /></section></div>;

describe('share links', () => {
  it.each(Object.entries(modules))('%s', async (path, load) => {
    const Demo = (await load())[path.match(/(\w+)\.tsx$/)![1]];
    const first = render(lesson(Demo));
    const button = () => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Share settings'));
    if (!button()) return;
    fireEvent.click(button()!);
    await wait(20);
    expect(copy, 'a link was made').toHaveBeenCalled();
    const url = new URL(copy.mock.calls[0][0]);
    first.unmount();
    history.replaceState(null, '', url.pathname + url.hash);
    render(lesson(Demo));
    await wait(60);
    expect(document.body.textContent).toContain('Shared settings loaded');
  }, 30000);

  it.each([
    ['-1.5,12.5'],
    ['-3,-0.5'],
  ])('sets the two roots of the spring to %s', async (values) => {
    const { SpringMassDemo } = await import('@/components/DiffEquations/Springs/SpringMassDemo');
    const first = render(lesson(SpringMassDemo));
    const share = async () => {
      copy.mockReset();
      fireEvent.click([...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Share settings'))!);
      await wait(20);
      return new URL(copy.mock.calls[0][0]).hash;
    };
    const changed = (await share()).replace(/:.*/, `:${values}`);
    first.unmount();
    history.replaceState(null, '', `/diff-equations/second-order${changed}`);
    render(lesson(SpringMassDemo));
    await wait(60);
    expect(document.body.textContent).toContain('Shared settings loaded');
    expect(await share()).toBe(changed);
  });
});
