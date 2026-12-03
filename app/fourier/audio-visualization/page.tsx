'use client';

import { FourierPageLayout } from '@/components/Fourier/FourierPageLayout';
import { AudioSpectrumDemo } from '@/components/Fourier/Audio/AudioSpectrumDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function AudioVisualizationPage() {
  return (
    <FourierPageLayout slug="audio-visualization">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Seeing Sound
        </h2>
        <p className="text-foreground/80">
          Sound is vibration, and the Fourier transform lets you <em>see</em> it. Press
          play and watch a tone break into its frequencies.
        </p>
      </section>

      {/* Audio Spectrum Demo */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Real-Time Audio Analyzer
        </h2>
        <p className="text-foreground/80 mb-6">
          Press Play, then switch between sine, square, sawtooth, and triangle tones and
          compare their spectra. A square wave shows only odd harmonics; a sawtooth shows
          all of them, shrinking as they rise. Try the bars, waveform, and circular views.
        </p>
        <AudioSpectrumDemo />
        <DeepDive title="Seeing Sound" accentColor="purple">
          <p>
            Sound is vibration, and the Fourier transform lets us see what frequencies
            make up any sound. This is the technology behind music visualizers,
            equalizers, and audio analysis tools.
          </p>
          <p>
            Every musical instrument has a unique <strong>timbre</strong> or tone
            color, determined by the relative strengths of its harmonic frequencies.
            A piano and violin playing the same note sound different because their
            Fourier spectra are different!
          </p>
          <p>
            Generate tones and watch their frequency spectra in real-time. Compare how
            different waveforms produce different harmonic patterns.
          </p>
        </DeepDive>
        <DeepDive title="Understanding the Display" accentColor="purple">
          <p>
            <strong>Bars View</strong>: Each bar represents a frequency range. Height shows
            how much energy is at that frequency. Low frequencies on the left, high on the
            right.
          </p>
          <p>
            <strong>Waveform View</strong>: Shows the actual audio signal oscillating over
            time. This is the time-domain view - what a microphone or speaker diaphragm
            actually does.
          </p>
          <p>
            <strong>Circular View</strong>: Same frequency data arranged in a circle - a
            popular visualization for music players and VJ software.
          </p>
        </DeepDive>
        <DeepDive title="Harmonics: The Building Blocks of Timbre" accentColor="purple">
          <p>
            When you play a note, you don&apos;t just hear a single frequency. You hear
            the <strong>fundamental</strong> plus <strong>harmonics</strong> - frequencies
            at 2x, 3x, 4x, etc. the fundamental.
          </p>
          <p className="text-sm">
            For A4 (440 Hz), the harmonics are:
          </p>
          <div className="grid grid-cols-4 gap-2 text-sm font-mono">
            <div>1st: 440 Hz</div>
            <div>2nd: 880 Hz</div>
            <div>3rd: 1320 Hz</div>
            <div>4th: 1760 Hz</div>
          </div>
          <p>
            In the demo, try <strong>square wave</strong> to see only odd harmonics
            (1, 3, 5...) or <strong>sawtooth</strong> to see all harmonics with
            decreasing amplitude.
          </p>
        </DeepDive>
        <DeepDive title="Real-World Applications" accentColor="purple">
          <p>
            <strong>Music Production</strong>: Equalizers, compressors, and audio effects
            all work by manipulating the frequency spectrum.
          </p>
          <p>
            <strong>Speech Recognition</strong>: Voice assistants use spectrograms
            (time-varying frequency analysis) to understand speech.
          </p>
          <p>
            <strong>Audio Compression</strong>: MP3 and AAC remove frequencies that humans
            can&apos;t easily hear, determined by psychoacoustic models.
          </p>
          <p>
            <strong>Music Identification</strong>: Shazam creates fingerprints from
            frequency peaks to identify songs.
          </p>
        </DeepDive>
      </section>
    </FourierPageLayout>
  );
}
