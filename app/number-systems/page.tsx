import type { Metadata } from 'next';
import { NumberSystemsRoom } from '@/components/NumberSystems/Room/NumberSystemsRoom';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { NumberSystemsIcon } from '@/components/shared/ModuleIcons';
import { NUMBER_SYSTEMS_PAGES } from '@/lib/number-systems-config';
import { demoCount, getModule } from '@/lib/modules';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('number-systems'),
  description:
    'Climb from counting numbers to octonions and surreals. Zoom into the number line for ever, steer with quaternions, count in base i − 1 and see what each new number costs.',
  keywords: [
    'number systems',
    'natural numbers',
    'integers',
    'rational numbers',
    'real numbers',
    'complex numbers',
    'quaternions',
    'octonions',
    'sedenions',
    'surreal numbers',
    'Dedekind cut',
    'Peano axioms',
    'negative base',
    'twindragon',
    'golden ratio base',
    'balanced ternary',
    'Babylonian numerals',
    'Maya numerals',
    'Egyptian fractions',
    'fundamental theorem of algebra',
    'gimbal lock',
    'Fano plane',
    'Hurwitz theorem',
    'finite fields',
    'dual numbers',
    'hyperreal numbers',
    'floating point',
  ],
  ...moduleShareMetadata('number-systems'),
};

export default function NumberSystemsOverview() {
  return (
    <ModuleOverviewLayout room={<NumberSystemsRoom />} name="Number Systems" route="/number-systems" accentColor="cyan" icon={<NumberSystemsIcon size={64} />} pages={NUMBER_SYSTEMS_PAGES}>
      <p className="text-lg text-foreground/80">
        What is a number? Counting gives us 1, 2, 3. But counting cannot take 3 from 1, share two loaves among five people, or
        measure the diagonal of a square. Each time, somebody made a new kind of number that could. Here you can make them
        yourself: negative numbers, fractions, the whole line, numbers that turn a plane or a spacecraft, numbers with eight
        parts, and numbers larger than every counting number. Every gift has a price, and you can watch it being paid.
        <strong className="mt-2 block text-base text-module">{demoCount(getModule('number-systems'))} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also: <ModuleLink href="/real-analysis">Real Analysis</ModuleLink> for what the real numbers make possible,{' '}
        <ModuleLink href="/set-theory">Set Theory</ModuleLink> for numbers made of sets and the sizes of infinity,{' '}
        <ModuleLink href="/rings-and-fields">Rings and Fields</ModuleLink> for arithmetic by its laws alone,{' '}
        <ModuleLink href="/complex-analysis">Complex Analysis</ModuleLink> for functions of a complex number,{' '}
        <ModuleLink href="/p-adic-numbers">p-adic Numbers</ModuleLink> for the other way to fill the gaps,{' '}
        <ModuleLink href="/lie-groups">Lie Groups</ModuleLink> for turns of space as a space of their own,{' '}
        <ModuleLink href="/number-theory">Number Theory</ModuleLink> for the secrets of the whole numbers,{' '}
        <ModuleLink href="/game-theory">Game Theory</ModuleLink> for surreal numbers as games,{' '}
        <ModuleLink href="/convexity-and-polytopes">Convexity and Polytopes</ModuleLink> for solids in the space where quaternions live,{' '}
        <ModuleLink href="/schanuels-conjecture">Schanuel’s Conjecture</ModuleLink> for what is not known about e and π, and{' '}
        <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink> for numbers as switches.
      </p>
    </ModuleOverviewLayout>
  );
}
