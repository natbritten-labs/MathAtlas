import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DemoFrame, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useDemoTarget } from '@/components/shared/DemoShare';
import { MandelbrotExplorer } from '@/components/Fractals/Mandelbrot/MandelbrotExplorer';
import { Attractor2DGallery } from '@/components/Fractals/Attractors/Attractor2DGallery';
import { readDemo } from '@/lib/share/demo';
import { LazyMount } from '@/components/shared/LazyMount';

const copy = vi.fn();
beforeEach(() => {
  // The Fractals canvases watch their own size, which jsdom cannot report.
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
  history.replaceState(null, '', '/fractals/mandelbrot?utm_source=test');
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: copy } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  copy.mockReset();
  history.replaceState(null, '', '/');
});

function Demo() {
  const [state, set] = useState({ n: 2, mode: 'a', enabled: false });
  return <DemoFrame>
    <LabeledSlider label="Size" min={1} max={10} value={state.n} onValueChange={n => set({ ...state, n })} />
    <OptionGroup aria-label="Mode" options={[{value: 'a', label: 'A'}, {value: 'b', label: 'B'}]}
      value={state.mode} onValueChange={mode => set({ ...state, mode })} />
    <ToggleButton pressed={state.enabled} onPressedChange={enabled => set({ ...state, enabled })}>Grid</ToggleButton>
    <input defaultValue="private text" />
    <output>{[state.n, state.mode, String(state.enabled)].join('/')}</output>
  </DemoFrame>;
}

function Lesson() {
  const ref = useDemoTarget();
  return <div ref={ref} data-lesson-content>
    <section><Demo /></section>
    <section><LazyMount minHeight={400}><Demo /></LazyMount></section>
  </div>;
}

async function copyAndReopen(index = 0) {
  fireEvent.click(screen.getAllByRole('button', { name: 'Share settings' })[index]);
  await screen.findByText('Link copied');
  const url = new URL(copy.mock.calls[0][0]);
  expect(url.search).toBe('');
  expect(url.href).not.toContain('private');
  cleanup();
  history.replaceState(null, '', url.pathname + url.hash);
  return url;
}

it('prepares a public report with the selected demo settings and no private inputs', () => {
  render(<Lesson />);
  fireEvent.change(screen.getAllByRole('slider')[1], { target: { value: '7' } });
  const link = screen.getAllByRole<HTMLAnchorElement>('link', { name: 'Report on GitHub' })[1];
  link.addEventListener('click', event => event.preventDefault());
  fireEvent.click(link);
  const body = new URL(link.href).searchParams.get('body');
  expect(body).toMatch(/mandelbrot#demo=1\.1\.[a-z0-9]+:7,0,0/);
  expect(body).not.toMatch(/utm_source|private/);
});

it('restores only the selected frame, including controls sharing one state object', async () => {
  const lesson = <StrictMode><Lesson /></StrictMode>;
  render(lesson);
  fireEvent.change(screen.getAllByRole('slider')[1], { target: { value: '7' } });
  fireEvent.click(screen.getAllByText('B')[1]);
  fireEvent.click(screen.getAllByText('Grid')[1]);
  expect(screen.getByText('7/b/true')).toBeInTheDocument();
  await copyAndReopen(1);
  render(lesson);
  await screen.findByText('7/b/true');
  expect(screen.getByText('2/a/false')).toBeInTheDocument();
  fireEvent.click(screen.getAllByText('Grid')[1]);
  expect(screen.getByText('7/b/false')).toBeInTheDocument();
});

it('shares a precise Mandelbrot center, zoom, palette and iteration count', async () => {
  const demo = <div data-lesson-content><section><MandelbrotExplorer /></section></div>;
  render(demo);
  fireEvent.click(screen.getByText('Seahorse Valley'));
  const palette = screen.getByRole('combobox') as HTMLSelectElement;
  fireEvent.change(palette, { target: { value: palette.options[1].value } });
  const url = await copyAndReopen();
  expect(readDemo(url.hash)?.values).toEqual([-0.7436438870371587, 0.1318259043091895, 100000, 500, 1]);
  render(demo);
  // The slider is logarithmic, so look at the number beside it.
  await screen.findByText('500');
  expect(await copyAndReopen()).toEqual(url);
});

it('restores a different attractor and its customized coefficients', async () => {
  const demo = <div data-lesson-content><section><Attractor2DGallery /></section></div>;
  render(demo);
  fireEvent.click(screen.getByText('Hénon'));
  fireEvent.change(screen.getAllByRole('slider')[0], { target: { value: '1.23' } });
  const url = await copyAndReopen();
  render(demo);
  await waitFor(() => expect(screen.getAllByRole('slider')[0]).toHaveValue('1.23'));
  expect(await copyAndReopen()).toEqual(url);
});

it('rejects malformed, oversized, nonfinite and out-of-range settings', async () => {
  for (const hash of ['#demo=2.0.a:1', '#demo=1.0.a:1,,3', '#demo=1.0.a:1e400', '#demo=1.0.a:' + '0,'.repeat(1000)]) {
    expect(readDemo(hash)).toBeNull();
  }
  history.replaceState(null, '', '/fractals/mandelbrot#demo=1.0.mandelbrot:0,0,1e99,500,0');
  render(<div data-lesson-content><section><MandelbrotExplorer /></section></div>);
  const url = await copyAndReopen();
  expect(readDemo(url.hash)?.values).toEqual([-0.5, 0, 200, 200, 0]);
});

it('restores settings after an offscreen demo mounts and skips an unrelated frame', async () => {
  render(<Lesson />);
  fireEvent.change(screen.getAllByRole('slider')[1], { target: { value: '9' } });
  await copyAndReopen(1);
  let reveal: () => void;
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      reveal = () => callback([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  });
  render(<Lesson />);
  expect(screen.getAllByRole('slider')).toHaveLength(1);
  act(() => reveal());
  await screen.findByText('9/a/false');
  expect(screen.getByText('2/a/false')).toBeInTheDocument();
});

it('can restore a different link on the same lesson without reloading', async () => {
  render(<Lesson />);
  fireEvent.change(screen.getAllByRole('slider')[0], { target: { value: '6' } });
  const url = await copyAndReopen();
  history.replaceState(null, '', url.pathname);
  render(<Lesson />);
  history.replaceState(null, '', url.pathname + url.hash);
  fireEvent(window, new HashChangeEvent('hashchange'));
  await screen.findByText('6/a/false');
});

it('never shares an action-only demo or a field outside a lesson', () => {
  render(<><div data-lesson-content><DemoFrame><button>Reset</button></DemoFrame></div><Demo /></>);
  expect(screen.queryByText('Share settings')).toBeNull();
});
