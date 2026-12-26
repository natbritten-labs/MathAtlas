import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FindThePast } from '@/components/CellularAutomata/Backwards/FindThePast';
import { BallGate } from '@/components/CellularAutomata/Backwards/BallGate';
import { CallItBack } from '@/components/CellularAutomata/Backwards/CallItBack';
import { ReadItTwice } from '@/components/CellularAutomata/Copy/ReadItTwice';
import { TimeMachine } from '@/components/CellularAutomata/Forever/TimeMachine';
import { LangtonsAnt } from '@/components/CellularAutomata/Limits/LangtonsAnt';
import { OneRowDecided } from '@/components/CellularAutomata/Limits/OneRowDecided';
import { GrowAndHeal } from '@/components/CellularAutomata/Growing/GrowAndHeal';
import { pretendCanvas } from './canvas';

beforeAll(() => pretendCanvas());
afterEach(cleanup);
const page = () => document.body.textContent ?? '';
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pick = (name: string | RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const slide = (label: string | RegExp, value: number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });

describe('what the demos say', () => {
  it('has the right verdict for rules of every kind', () => {
    render(<OneRowDecided />);
    expect(page()).toContain('Under rule 110 the row 01010 has no parent');
    slide('Rule', 170);
    expect(page()).toContain('never loses anything');
    slide('Rule', 90);
    expect(page()).toContain('Every row has a parent under rule 90, but not just one');
    expect(page()).toContain('number 1 of 4');
    slide('Rule', 0);
    expect(page()).toContain('No row turns into yours');
  });
  it('writes a piece without a parent into the row for every rule that has one', () => {
    render(<OneRowDecided />);
    for (const rule of [0, 4, 22, 30, 54, 94, 126, 184, 232, 255]) {
      slide('Rule', rule);
      const button = screen.queryByRole('button', { name: 'Write in an impossible piece' });
      if (!button) continue;
      fireEvent.click(button);
      expect(page(), `rule ${rule}`).toContain('No row turns into yours');
    }
  });
  it('lets the keyboard change the ant’s start', () => {
    render(<LangtonsAnt />);
    expect(page()).toContain('From these ten squares there is no highway');
    pick('Empty plane');
    const board = screen.getByRole('application');
    fireEvent.keyDown(board, { key: 'ArrowRight' });
    fireEvent.keyDown(board, { key: 'Enter' });
    expect(page()).toContain('Yours');
    expect(page()).toMatch(/1\s*black squares at the start/);
    expect(page()).not.toContain('From these ten squares there is no highway');
  });
  it('finds a past for the face and none for an orphan', () => {
    render(<FindThePast />);
    expect(page()).toContain('checked by running it');
    pick('An orphan, 2017');
    expect(page()).toContain('Every possible past has been ruled out');
  });
  it('reads the ball gate’s table from its runs', () => {
    const { container } = render(<BallGate />);
    const rows = [...container.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')].map((d) => d.textContent).join(''));
    expect(rows).toEqual(['00000', '01100', '10001', '11010']);
  });
  it('does not claim that a disturbed past comes back whole', () => {
    render(<CallItBack />);
    press('Change one cell');
    expect(page()).not.toContain('The ring is back, cell by cell');
  });
  it('lets a scar die with its owner and a changed tape live on', () => {
    render(<ReadItTwice />);
    const before = page();
    press('Scar the first body');
    const scar = page();
    expect(scar).not.toBe(before);
    press('Mend everything');
    press('Change its tape');
    expect(page()).not.toBe(scar);
  });
  it('refuses a generation it cannot read', () => {
    render(<TimeMachine />);
    const box = screen.getByRole('textbox');
    for (const text of ['', 'soon', '-5', '1.5', '1e99999']) {
      fireEvent.change(box, { target: { value: text } });
      expect(page(), text).not.toMatch(/NaN|undefined/);
    }
  });
  it('knows a dead board from a healing one', () => {
    render(<GrowAndHeal />);
    press('Kill every cell');
    expect(page()).toContain('Every cell is dead');
  });
});
