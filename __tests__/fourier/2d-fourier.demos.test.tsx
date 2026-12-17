import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { WavesOfAnImage } from '@/components/Fourier/TwoDimensions/WavesOfAnImage';
import { MagnitudeAndPhase } from '@/components/Fourier/TwoDimensions/MagnitudeAndPhase';
import { FrequencyMasks } from '@/components/Fourier/TwoDimensions/FrequencyMasks';
import { JpegBlocks } from '@/components/Fourier/TwoDimensions/JpegBlocks';
import { exerciseComponent, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

/** jsdom gives every element a zero-size box; give canvases a 256-pixel square so clicks map to pixels. */
function sizeCanvases(container: HTMLElement) {
  container.querySelectorAll('canvas').forEach((c) => {
    c.getBoundingClientRect = () => ({ left: 0, top: 0, width: 256, height: 256, right: 256, bottom: 256, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  });
}

describe('2D Fourier demos', () => {
  it('survives every control', () => {
    for (const Demo of [WavesOfAnImage, MagnitudeAndPhase, FrequencyMasks, JpegBlocks]) exerciseComponent(Demo);
  });

  it('waves: the slider adds waves and a click on the spectrum picks one', () => {
    const { container } = render(<WavesOfAnImage />);
    sizeCanvases(container);
    fireEvent.change(screen.getByLabelText('waves kept (largest first)'), { target: { value: '0' } });
    expect(container.textContent).toMatch(/With only 1 wave/);
    fireEvent.change(screen.getByLabelText('waves kept (largest first)'), { target: { value: '100' } });
    expect(container.textContent).toMatch(/100\.00% of the image’s energy/);
    const spectrum = screen.getByLabelText(/The spectrum: brightness/);
    fireEvent.pointerDown(spectrum, { clientX: 128 + 4 * 6, clientY: 128, pointerId: 1 });
    expect(container.textContent).toMatch(/You picked the wave with 6 cycles across and 0 down/);
    fireEvent.pointerDown(spectrum, { clientX: 130, clientY: 130, pointerId: 1 });
    expect(container.textContent).toMatch(/zero-frequency wave/);
  });

  it('magnitude and phase: each hybrid follows its phase donor', () => {
    const { container } = render(<MagnitudeAndPhase />);
    expect(container.textContent).toMatch(/The first hybrid matches the shapes/);
    fireEvent.click(screen.getByRole('radio', { name: 'Magnitude only' }));
    expect(container.textContent).toMatch(/nothing recognisable is left/);
  });

  it('masks: removing the spikes removes the stripes', () => {
    const { container } = render(<FrequencyMasks />);
    expect(container.textContent).toMatch(/spoiled by stripes/);
    fireEvent.click(screen.getByRole('button', { name: 'Remove spikes' }));
    expect(container.textContent).toMatch(/The stripes vanish and the error against the clean picture drops to 0\.0[01]/);
    fireEvent.click(screen.getByRole('button', { name: 'Low-pass' }));
    expect(container.textContent).toMatch(/Low-pass: only frequencies within 12 cycles/);
    sizeCanvases(container);
    fireEvent.pointerDown(screen.getByLabelText(/The spectrum; paint/), { clientX: 10, clientY: 10, pointerId: 1 });
    expect(container.textContent).toMatch(/You have removed \d+ of 16384 frequencies/);
    expectFinite(container);
  });

  it('masks: a picture with no periodic pattern has no spikes to remove, and says so', () => {
    const { container } = render(<FrequencyMasks />);
    fireEvent.click(screen.getByRole('button', { name: 'Interference' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Head phantom' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove spikes' }));
    expect(container.textContent).toMatch(/nothing to remove/);
    fireEvent.click(screen.getByRole('radio', { name: 'Landscape' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove spikes' }));
    expect(container.textContent).toMatch(/the \d+ spikes found are the image’s own regular patterns/);
  });

  it('JPEG: lower quality, fewer nonzero weights and a smaller file', () => {
    const { container } = render(<JpegBlocks />);
    const size = () => parseFloat((container.textContent ?? '').match(/of 64([\d.]+) KBestimated size/)?.[1] ?? 'NaN');
    const at50 = size();
    fireEvent.change(screen.getByLabelText('quality'), { target: { value: '5' } });
    expect(size()).toBeLessThan(at50);
    expect(container.textContent).toMatch(/the 8 × 8 tiles show/);
    fireEvent.change(screen.getByLabelText('quality'), { target: { value: '95' } });
    expect(size()).toBeGreaterThan(at50);
    expect(size()).toBeLessThan(16);
  });
});
