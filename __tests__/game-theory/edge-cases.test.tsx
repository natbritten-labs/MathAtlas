import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SetTheBluffs } from '@/components/GameTheory/Bluffing/SetTheBluffs';
import { LuckInSmallGroups } from '@/components/GameTheory/Evolution/LuckInSmallGroups';
import { TrafficLight } from '@/components/GameTheory/Focal/TrafficLight';
import { ThreeWayMix } from '@/components/GameTheory/Mixing/ThreeWayMix';
import { ChaseTheBestReply } from '@/components/GameTheory/Nash/ChaseTheBestReply';
import { TournamentArena } from '@/components/GameTheory/Repeated/TournamentArena';
import { BuildARoad } from '@/components/GameTheory/Sharing/BuildARoad';
import { PayIntoThePot } from '@/components/GameTheory/Sharing/PayIntoThePot';
import { inHull, type Point } from '@/lib/game-theory/regions';

afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });

describe('what the demos say away from their first settings', () => {
  it('tells whether a point lies in a region, a segment or a single point', () => {
    const square: Point[] = [[0, 0], [2, 0], [2, 2], [0, 2]];
    expect(inHull([1, 1], square)).toBe(true);
    expect(inHull([2, 1], square)).toBe(true);
    expect(inHull([2.1, 1], square)).toBe(false);
    expect(inHull([1, 1], [[0, 0], [2, 2]])).toBe(true);
    expect(inHull([1, 1.1], [[0, 0], [2, 2]])).toBe(false);
    expect(inHull([3, 3], [[0, 0], [2, 2]])).toBe(false);
    expect(inHull([1, 1], [[1, 1]])).toBe(true);
    expect(inHull([1, 1.1], [[1, 1]])).toBe(false);
  });

  it('the best light is still obeyed when its weights are awkward fractions', () => {
    const { container } = render(<TrafficLight />);
    for (const value of ['6.37', '5.9', '4.13', '6.71']) {
      fireEvent.change(container.querySelectorAll('input[type="text"]')[0], { target: { value } });
      press('Best light that both obey');
      expect(page(), value).toContain('nothingto gain by disobeying');
    }
  });

  it('only credits a public coin when a coin could do as well', () => {
    render(<TrafficLight />);
    expect(page()).toContain('A coin tossed in public');
    press('Best light that both obey');
    expect(page()).not.toContain('A coin tossed in public between Nash equilibria could');
  });

  it('counts every switch, however long the chase', () => {
    render(<ChaseTheBestReply />);
    const turn = () => screen.getAllByRole('button', { name: /^(You|They) switch$/ }).find((b) => !(b as HTMLButtonElement).disabled);
    // Deal until a table comes up in which the chase goes round and round.
    let made = 0;
    for (let deal = 0; deal < 60 && made < 50; deal++) {
      press('Deal a new table');
      for (made = 0; made < 50; made++) { const b = turn(); if (!b) break; fireEvent.click(b); }
    }
    expect(made).toBe(50);
    expect(page()).toContain('50switches so far');
  });

  it('a first player who never bets is not said to bet the king', () => {
    render(<SetTheBluffs />);
    expect(page()).toContain('bets only with the king');
    slide('First: bet the king', 0);
    expect(page()).not.toContain('bets only with the king');
    expect(page()).toContain('never opens with a bet');
  });

  it('a planner with nothing to add says so', () => {
    render(<BuildARoad />);
    pick('A planner chooses');
    expect(page()).toContain('Some drivers in it could save time by switching');
    press('Shortcut open');
    expect(page()).toContain('no better than the drivers do by themselves');
  });

  it('allows for fines when it says that giving nothing pays', () => {
    render(<PayIntoThePot />);
    expect(page()).not.toContain('fines aside');
    press('Matchers may pay to fine low givers');
    expect(page()).toContain('fines aside');
  });

  it('does not call always defecting unbeaten once moves can slip', () => {
    render(<TournamentArena />);
    expect(page()).toContain('Always Defect never loses a single match');
    slide('Slips: how often a move comes out wrong', 5);
    expect(page()).not.toContain('Always Defect never loses a single match');
  });

  it('does not say a favourite usually dies out', () => {
    render(<LuckInSmallGroups />);
    pick('Always a little better');
    slide('Population', 40);
    slide('How much payoffs matter to breeding', 1);
    expect(page()).toContain('It still usually dies out');
    slide('Population', 2);
    slide('How much payoffs matter to breeding', 20);
    expect(page()).not.toContain('It still usually dies out');
  });

  it('starts away from the yellow dot and names a winning reply', () => {
    render(<ThreeWayMix />);
    expect(page()).toContain('Away from the yellow dot somebody can profit');
  });
});
