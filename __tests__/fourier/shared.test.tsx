import React, { useRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { fmt, functionPath, linePath, makeFrame, niceTicks } from '@/components/Fourier/shared/plot';
import { playPartials, playSamples, useSound } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

describe('plot helpers', () => {
  it('maps the data box onto the frame and back', () => {
    const f = makeFrame(400, 200, [0, 10], [-1, 1]);
    expect(f.x(0)).toBe(f.left);
    expect(f.x(10)).toBe(f.right);
    expect(f.y(-1)).toBe(f.bottom);
    expect(f.invertX(f.x(3.7))).toBeCloseTo(3.7, 12);
    expect(f.invertY(f.y(0.25))).toBeCloseTo(0.25, 12);
  });

  it('survives degenerate domains and non-finite data', () => {
    const f = makeFrame(100, 100, [2, 2], [0, 0]);
    expect(Number.isFinite(f.x(2))).toBe(true);
    const d = linePath([0, 1, 2, 3], [0, NaN, Infinity, 1e300], makeFrame(100, 100, [0, 3], [0, 1]));
    expect(d).not.toMatch(/NaN|Infinity/);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(functionPath((x) => 1 / x, makeFrame(100, 100, [-1, 1], [-5, 5]), 101)).not.toMatch(/NaN|Infinity/);
  });

  it('picks round ticks and prints numbers without NaN or −0', () => {
    expect(niceTicks(0, 1, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(niceTicks(-3.2, 7.9, 5)).toEqual([0, 5]);
    expect(niceTicks(-3.2, 7.9, 10)).toEqual([-2, 0, 2, 4, 6]);
    expect(niceTicks(1, 1)).toEqual([]);
    expect(fmt(NaN)).toBe('—');
    expect(fmt(-0.0001, 2)).toBe('0.00');
    expect(fmt(-1.5, 1)).toBe('−1.5');
  });
});

function Sounding() {
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);
  return (
    <div ref={ref}>
      <SoundControls
        playing={sound.playing}
        supported={sound.supported}
        onPlay={() => sound.play((ctx, out) => playPartials(ctx, out, [{ freq: 440, amp: 0.5 }, { freq: NaN, amp: 1 }]))}
        onStop={sound.stop}
      />
      <button type="button" onClick={() => sound.play((ctx, out) => playSamples(ctx, out, [0, 0.5, NaN, 2, -3], 8000))}>
        Samples
      </button>
    </div>
  );
}

describe('sound', () => {
  it('plays only on a click, stops, and respects the mute', () => {
    const { container, unmount } = render(<Sounding />);
    expect(screen.getByRole('button', { name: 'Play' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Unmute sound' }));
    fireEvent.click(screen.getByRole('button', { name: 'Samples' }));
    expectFinite(container);
    unmount();
  });
});
