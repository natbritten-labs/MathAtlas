'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  baseMoney,
  broadMoney,
  capitalRatio,
  centralBankBuys,
  initialSystem,
  makeLoan,
  payAcross,
  repayLoan,
  settleInterbank,
  totalAssets,
  withdrawCash,
  type BankSheet,
  type BankingSystem,
} from '@/lib/macroeconomics/banking';
import { fmt } from '../shared/chart';

/**
 * Two banks' balance sheets, double entry. Making a loan adds a loan to the
 * bank's assets and a deposit to its liabilities at the same moment: new
 * money. Payments between the banks move deposits and settle in reserves;
 * quantitative easing swaps bonds for reserves without creating deposits;
 * repaying a loan destroys money. Changed figures flash.
 */

type Row = { key: keyof BankSheet; label: string };
const ASSETS: Row[] = [
  { key: 'reserves', label: 'Reserves at the Fed' },
  { key: 'loans', label: 'Loans' },
  { key: 'bonds', label: 'Bonds' },
  { key: 'interbankLending', label: 'Lent to other bank' },
];
const LIABS: Row[] = [
  { key: 'deposits', label: 'Customer deposits' },
  { key: 'interbankBorrowing', label: 'Borrowed from other bank' },
  { key: 'equity', label: 'Equity (capital)' },
];

function Sheet({ bank, prev }: { bank: BankSheet; prev: BankSheet | null }) {
  const cell = (r: Row) => {
    const v = bank[r.key] as number;
    const before = prev ? (prev[r.key] as number) : v;
    const changed = Math.abs(v - before) > 1e-9;
    return (
      <div key={r.key} className={`flex justify-between gap-2 rounded px-1.5 py-0.5 ${changed ? 'bg-primary/20' : ''}`}>
        <span className="text-muted-foreground">{r.label}</span>
        <span className="font-mono tabular-nums">
          {fmt(v, 0)}
          {changed && <span className={v > before ? ' text-emerald-400' : ' text-rose-400'}> {v > before ? '+' : '−'}{fmt(Math.abs(v - before), 0)}</span>}
        </span>
      </div>
    );
  };
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-semibold">{bank.name}</span>
        <span className="text-xs text-muted-foreground">capital ratio {fmt(100 * capitalRatio(bank), 1)}%</span>
      </div>
      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <div>
          <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Assets</div>
          {ASSETS.map(cell)}
          <div className="mt-1 flex justify-between border-t px-1.5 pt-1 font-semibold">
            <span>Total</span>
            <span className="font-mono">{fmt(totalAssets(bank), 0)}</span>
          </div>
        </div>
        <div>
          <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Liabilities and equity</div>
          {LIABS.map(cell)}
          <div className="mt-1 flex justify-between border-t px-1.5 pt-1 font-semibold">
            <span>Total</span>
            <span className="font-mono">{fmt(bank.deposits + bank.interbankBorrowing + bank.equity, 0)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoansCreateDeposits() {
  const [state, setState] = useState<BankingSystem>(initialSystem);
  const [prev, setPrev] = useState<BankingSystem | null>(null);
  const act = (f: (s: BankingSystem) => BankingSystem) => {
    setPrev(state);
    setState(f(state));
  };
  const m = broadMoney(state);
  const b = baseMoney(state);
  const dm = prev ? m - broadMoney(prev) : 0;
  const last = state.log[state.log.length - 1];

  return (
    <DemoFrame>
      <div className="grid gap-3 p-4 md:grid-cols-2">
        <Sheet bank={state.banks[0]} prev={prev?.banks[0] ?? null} />
        <Sheet bank={state.banks[1]} prev={prev?.banks[1] ?? null} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(m, 0)} label={`broad money: deposits + cash${dm ? ` (${dm > 0 ? '+' : '−'}${fmt(Math.abs(dm), 0)})` : ''}`} tone="emerald" />
          <DemoStat value={fmt(b, 0)} label="base money: reserves + cash" tone="violet" />
          <DemoStat value={fmt(state.cash, 0)} label="cash held by the public" />
          <DemoStat value={fmt(m / Math.max(1e-9, b), 2)} label="broad ÷ base money" tone="amber" />
        </div>
        <DemoCallout>
          {last ??
            'Each bank starts with 100 of deposits, backed by loans, bonds and a little in reserves. Make a loan and watch where the money comes from.'}
          {last && last.includes('lends') && ' The bank did not lend out anyone’s savings: it created a deposit by typing it in.'}
          {last && last.includes('repays') && !last.includes('overnight') && ' Repaying a loan is the reverse of making one.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => act((s) => makeLoan(s, 0, 20))}>Bank A lends 20</ActionButton>
          <ActionButton onClick={() => act((s) => makeLoan(s, 1, 20))}>Bank B lends 20</ActionButton>
          <ActionButton onClick={() => act((s) => payAcross(s, 0, 30))}>A’s customer pays B’s 30</ActionButton>
          <ActionButton onClick={() => act((s) => payAcross(s, 1, 30))}>B’s customer pays A’s 30</ActionButton>
          <ActionButton onClick={() => act((s) => settleInterbank(s))}>Repay overnight loans</ActionButton>
          <ActionButton onClick={() => act((s) => centralBankBuys(s, 0, 10))}>Fed buys 10 of bonds (QE)</ActionButton>
          <ActionButton onClick={() => act((s) => withdrawCash(s, 1, 5))}>Withdraw 5 in cash</ActionButton>
          <ActionButton onClick={() => act((s) => repayLoan(s, 0, 20))}>A borrower repays 20</ActionButton>
          <ActionButton
            onClick={() => {
              setPrev(null);
              setState(initialSystem());
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Stylised balance sheets in billions. Every action changes both sides of a balance sheet by the same amount, so assets
          always equal liabilities plus equity. Capital ratio here is equity over loans, a stand-in for risk-weighted assets.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
