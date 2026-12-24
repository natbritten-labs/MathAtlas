import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SetTheBluffs } from '@/components/GameTheory/Bluffing/SetTheBluffs';
import { SizeOfTheBet } from '@/components/GameTheory/Bluffing/SizeOfTheBet';
import { CanAnyoneObject } from '@/components/GameTheory/Coalitions/CanAnyoneObject';
import { NimGame } from '@/components/GameTheory/Combinatorial/NimGame';
import { FindThePattern } from '@/components/GameTheory/Combinatorial/FindThePattern';
import { TrafficLight } from '@/components/GameTheory/Focal/TrafficLight';
import { MakeThemIndifferent } from '@/components/GameTheory/Mixing/MakeThemIndifferent';
import { FindEveryEquilibrium } from '@/components/GameTheory/Nash/FindEveryEquilibrium';
import { BornDayByDay } from '@/components/GameTheory/Numbers/BornDayByDay';
import { PayoffMatrixBuilder } from '@/components/GameTheory/Payoffs/PayoffMatrixBuilder';
import { TournamentArena } from '@/components/GameTheory/Repeated/TournamentArena';
import { WhatPatienceAllows } from '@/components/GameTheory/Repeated/WhatPatienceAllows';
import { BuildARoad } from '@/components/GameTheory/Sharing/BuildARoad';
import { PayIntoThePot } from '@/components/GameTheory/Sharing/PayIntoThePot';
import { WorstCaseRoads } from '@/components/GameTheory/Sharing/WorstCaseRoads';
import { EmptyThreats } from '@/components/GameTheory/Unfold/EmptyThreats';
import { TwoLinesMeet } from '@/components/GameTheory/ZeroSum/TwoLinesMeet';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });

describe('what the demos tell the reader', () => {
  it('names the dilemma, and admits when a table has no resting place', () => {
    render(<PayoffMatrixBuilder />);
    expect(page()).toContain('Yet cooperate and cooperate would be better for both');
    pick('Matching pennies');
    expect(page()).not.toContain('Once at');
  });

  it('finds seven equilibria, and says so exactly', () => {
    render(<FindEveryEquilibrium />);
    expect(page()).toContain('Exactly 7 equilibria');
    expect(page()).toContain('6/11 A + 3/11 B + 2/11 C');
  });

  it('a bigger fine moves the checking and not the dodging', () => {
    render(<MakeThemIndifferent />);
    slide('Fine for dodging', 30);
    expect(page()).toContain('10.0%');
    slide('Fine for dodging', 60);
    expect(page()).toContain('It did nothing to dodging');
  });

  it('goes to the peak of the roof', () => {
    render(<TwoLinesMeet />);
    expect(page()).toContain('they hurt you most with Q');
    expect(page()).toContain('7/3');
    press('Go to the peak');
    expect(page()).not.toContain('raises your worst case');
  });

  it('the best obeyed light beats a public coin', () => {
    render(<TrafficLight />);
    expect(page()).toContain('4.5 and 4.5');
    press('Best light that both obey');
    expect(page()).toContain('5.25 and 5.25');
    expect(page()).toContain('nothingto gain by disobeying');
    press('Always tell both to wait');
    expect(page()).not.toContain('nothingto gain by disobeying');
  });

  it('an empty threat becomes real when fighting pays', () => {
    render(<EmptyThreats />);
    expect(page()).toContain('The threat is empty');
    press('Work backwards from the ends');
    expect(page()).not.toContain('The threat is empty');
  });

  it('bluffing rates', () => {
    render(<SetTheBluffs />);
    expect(page()).toContain('−1/18');
    cleanup();
    render(<SizeOfTheBet />);
    expect(page()).toContain('less than 33.3%');
    press('Use the equilibrium rate');
    expect(page()).not.toContain('less than 33.3%');
  });

  it('a field of two friends finishes level', () => {
    render(<TournamentArena />);
    expect(page()).toContain('ahead of second place');
    for (const name of ['Always Defect', 'Joss', 'Coin Toss', 'Grim Trigger', 'Win–Stay, Lose–Shift', 'Generous Tit for Tat']) press(name);
    expect(page()).toContain('strategies level at the top');
    expect(page()).toContain('Everybody here');
  });

  it('steady cooperation needs patience of one half', () => {
    render(<WhatPatienceAllows />);
    expect(page()).toContain('can police itself');
    slide('Patience: weight of the next round against this one', 40);
    expect(page()).not.toContain('can police itself');
  });

  it('roads, pots and prices', () => {
    render(<BuildARoad />);
    expect(page()).toContain('Opening the shortcut makes everybody’s trip 15 minutes longer');
    cleanup();
    render(<WorstCaseRoads />);
    expect(page()).toContain('exactly 4/3');
    cleanup();
    render(<PayIntoThePot />);
    expect(page()).toContain('Play round 4');
    press('Start again');
    expect(page()).toContain('Nobody has played yet');
    for (let i = 0; i < 10; i++) press(/^Play round/);
    expect(page()).toContain('Ten rounds are over');
  });

  it('an empty core is called empty', () => {
    render(<CanAnyoneObject />);
    expect(page()).toContain('the Shapley value lies inside the core');
    pick('Any two decide');
    expect(page()).not.toContain('lies inside the core');
  });

  it('nim, patterns and birthdays', () => {
    render(<NimGame />);
    expect(page()).toContain('1 move leaves every column even');
    cleanup();
    render(<FindThePattern />);
    expect(page()).toContain('the smallest whole number missing from that list is 2');
    cleanup();
    render(<BornDayByDay />);
    expect(page()).toContain('5/8 and red’s leaves 3/2 is worth 1.');
  });
});
