import React from 'react';
import type { Metadata } from 'next';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { Deeper, DemoSection, Lesson, LessonLink, Prose, Result, Takeaways } from '@/components/Functions/shared/Lesson';
import { WaveBuilder } from '@/components/Functions/Waves/WaveBuilder';
import { DaylightFit } from '@/components/Functions/Waves/DaylightFit';
import { TideTaker } from '@/components/Functions/Waves/TideTaker';

export const metadata: Metadata = {
  title: 'Waves and Periodic Functions | Functions and Their Graphs | MathAtlas',
  description:
    'Set the amplitude, period and shift of a wave, fit one to the length of the day in four cities, and take a month of real tides at Boston apart into the pull of the Moon and the Sun.',
};

export default function WavesPage() {
  return (
    <Lesson
      slug="waves-and-periodic-functions"
      intro={
        <p>
          Some things come round again: the seasons, the tides, a heartbeat, the note of a violin. A function that repeats itself after a fixed interval is called periodic, and the
          smoothest one of all is the sine wave. Four numbers are enough to fit it to almost anything that swings.
        </p>
      }
    >
      <DemoSection
        title="The Four Numbers of a Wave"
        lead="How far does it swing, how often, around what level, and when does it start? Drag the two dots or use the sliders."
        demo={<WaveBuilder />}
        minHeight={720}
      >
        <Formula>y = middle + amplitude · sin(2π(x − shift) / period)</Formula>
        <Prose>
          These are the same moves as in <LessonLink to="moving-graphs-around">Moving Graphs Around</LessonLink>, with names that suit a wave. Where the sine itself comes from, a
          point going round a circle, is the subject of <ModuleLink href="/geometry/sine-waves">Geometry: Sine Waves</ModuleLink>.
        </Prose>
        <Result kind="Definition">A function f is periodic with period p if f(x + p) = f(x) for every x. Shifting its graph by p leaves it looking exactly the same.</Result>
      </DemoSection>

      <DemoSection
        title="A Year of Daylight"
        lead="White dots give the time from sunrise to sunset through the year. Fit a wave to them, then change city."
        demo={<DaylightFit />}
        minHeight={720}
      >
        <Prose>
          The middle hardly moves from city to city. What changes is the amplitude, which grows with distance from the equator, and the timing, which flips between north and south.
        </Prose>
      </DemoSection>

      <DemoSection
        title="Taking the Tide Apart"
        lead="Here is the sea at Boston, hour by hour. First hunt for the one period that fits best, using the lower chart. Then switch on more waves."
        demo={<TideTaker />}
        minHeight={920}
      >
        <Prose>
          One wave catches most of it. The rest is the Moon’s changing distance, its swing north and south, and the pull of the Sun, each with a period known from astronomy. That is why tide
          tables can be printed years ahead.
        </Prose>
        <Deeper title="Adding waves together">
          <p>
            Two waves with slightly different periods drift in and out of step. When the Moon’s wave and the Sun’s agree, the tides are large: spring tides, near new and full moon. A
            week later they work against each other and the tides are small. The combined period is easy to work out from the two rates: 1/12 − 1/12.42 of a cycle an hour, which comes
            round about every 14.8 days.
          </p>
          <p>
            Joseph Fourier claimed that any periodic function at all can be built from enough sine waves. <ModuleLink href="/fourier">Fourier Analysis</ModuleLink> explains what is
            true in that claim and how to find the waves.
          </p>
        </Deeper>
      </DemoSection>

      <Takeaways
        points={[
          'A periodic function repeats after a fixed interval, its period.',
          'A sine wave is fixed by its middle, amplitude, period and shift.',
          'The length of the day follows a sine wave closely in most places, with an amplitude set by the latitude.',
          'Complicated rhythms, such as tides, can often be taken apart into a few simple waves.',
        ]}
        see={
          <>
            <ModuleLink href="/fourier">Fourier Analysis</ModuleLink>, <ModuleLink href="/geometry/the-unit-circle">Geometry: The Unit Circle</ModuleLink>, and{' '}
            <LessonLink to="finding-the-formula">Finding the Formula</LessonLink>.
          </>
        }
      />
    </Lesson>
  );
}
