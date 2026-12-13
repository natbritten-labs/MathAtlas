import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TwoTones } from '@/components/Fourier/Waves/TwoTones';
import { StandingWaves } from '@/components/Fourier/Waves/StandingWaves';
import { HarmonicTones } from '@/components/Fourier/Waves/HarmonicTones';
import { exerciseDemo, expectFinite, installBrowserStubs } from './driveDemo';

installBrowserStubs();
afterEach(cleanup);

const slider = (name: string) => screen.getByRole('slider', { name });

describe('Waves demos survive every control', () => {
  it('two tones: beats, interference and playing', () => {
    const { container } = render(<TwoTones />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Beats' }));
    expect(screen.getByText(/4 beats per second/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Same pitch' }));
    fireEvent.change(slider('phase of wave 2'), { target: { value: 180 } });
    expect(screen.getByText(/destructive interference/)).toBeTruthy();
    expect(screen.getByText(/silence from two sounds/)).toBeTruthy();
    fireEvent.change(slider('phase of wave 2'), { target: { value: 0 } });
    expect(screen.getByText(/constructive interference/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Fifth' }));
    expect(screen.getByText(/a perfect fifth/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play the sum' }));
    expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }));
    expect(screen.getByRole('button', { name: 'Play the sum' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Unmute sound' }));
    expectFinite(container);
  });

  it('standing waves: nodes appear only at equal strength, and the string fits whole half-waves', () => {
    const { container } = render(<StandingWaves />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Open line' }));
    fireEvent.change(slider('strength of the leftward wave'), { target: { value: 0 } });
    expect(screen.getByText(/There are no nodes/)).toBeTruthy();
    fireEvent.change(slider('strength of the leftward wave'), { target: { value: 1 } });
    expect(screen.getByText(/Nothing is travelling any more/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'String tied at both ends' }));
    fireEvent.change(slider('harmonic n'), { target: { value: 4 } });
    expect(screen.getByText(/with 5 nodes and 4 loops/)).toBeTruthy();
    expectFinite(container);
  });

  it('harmonic tones: recipes, editing bars and silence', () => {
    const { container } = render(<HarmonicTones />);
    exerciseDemo(container);
    fireEvent.click(screen.getByRole('radio', { name: 'Pure sine' }));
    expect(screen.getByText(/A pure sine/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Clarinet-like' }));
    expect(screen.getByText(/no even harmonics/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Bell' }));
    expect(screen.getByText(/strike note/)).toBeTruthy();
    // Drag on the spectrum: jsdom has no layout, so the pointer lands at the origin and edits the first bar.
    fireEvent.click(screen.getByRole('radio', { name: 'Pure sine' }));
    const spectrum = screen.getByRole('img', { name: /partials of the tone/ });
    fireEvent.pointerDown(spectrum, { clientX: 0, clientY: 0 });
    fireEvent.pointerMove(spectrum, { clientX: 1e6, clientY: 1e6 });
    fireEvent.pointerUp(spectrum);
    expectFinite(container);
    fireEvent.click(screen.getByRole('button', { name: 'Play the tone' }));
    expectFinite(container);
  });

  it('two tones: callouts stay true at silence and for a far-apart pair with an audible common pitch', () => {
    render(<TwoTones />);
    fireEvent.change(slider('amplitude of wave 1'), { target: { value: 0 } });
    fireEvent.change(slider('amplitude of wave 2'), { target: { value: 0 } });
    expect(screen.getByText(/Both waves have amplitude 0/)).toBeTruthy();
    fireEvent.change(slider('amplitude of wave 1'), { target: { value: 1 } });
    fireEvent.change(slider('amplitude of wave 2'), { target: { value: 1 } });
    // 330 Hz and 770 Hz are 3 : 7, both harmonics of 110 Hz: the sum repeats 110 times a second.
    fireEvent.change(slider('frequency of wave 1'), { target: { value: 330 } });
    fireEvent.change(slider('frequency of wave 2'), { target: { value: 770 } });
    expect(screen.getByText(/repeats 110 times a second/)).toBeTruthy();
    expect(screen.queryByText(/too slow to hear/)).toBeNull();
  });
});
