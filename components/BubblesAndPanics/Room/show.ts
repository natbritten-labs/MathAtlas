import { mulberry32 } from '@/lib/supply-and-demand/markets';
import { BANKS, CUSHIONS, cushionsLeft, failuresAfter, FIRST, LINKS, sheet, systems } from '@/lib/bubbles-and-panics/glass-banks';

/** Seconds a crack runs before the globe breaks */
export const CRACK = 0.6;
/** Seconds a loss takes to reach the lender. The threads are drawn to match. */
const LOSS = 0.55;
/** A full cushion of 4% fills this share of a globe, and others in proportion */
const OIL = 0.24 / 0.04;
const NEVER = 1e9;

interface Bank {
  standing: boolean;
  /** When it started to be blown; NEVER until then */
  blown: number;
  /** Capital left, as a share of assets, as shown and as it will be in a moment */
  oil: number;
  aim: number;
}
interface Thread {
  lender: number;
  borrower: number;
  /** The first of LINKS at which this loan exists */
  from: number;
  spun: number;
  /** When it came down, and whether the lender lost money on it */
  cut: number;
  loss: boolean;
}
/** What is left of a globe */
export interface Wreck { bank: number; at: number; fade: number }

export const grown = (b: Bank, now: number) => Math.min(1, Math.max(0, (now - b.blown) / 1.9));
export const share = (oil: number) => Math.max(0, oil) * OIL;

/** The banks in time: takes who fails, in which round, and what each loses from the model, and spreads it over the seconds */
export function createShow() {
  const nets = systems();
  const rng = mulberry32(77);
  const banks: Bank[] = Array.from({ length: BANKS }, () => ({ standing: false, blown: NEVER, oil: 0.04, aim: 0.04 }));
  const threads: Thread[] = nets[nets.length - 1].lends.flatMap((loans, lender) => loans.map((borrower) => ({
    lender, borrower, from: nets.findIndex((net) => net.lends[lender].includes(borrower)), spun: 0, cut: NEVER, loss: false,
  })));
  let wrecks: Wreck[] = [];
  let now = 0;
  let links = 0;
  let cushion = 1;
  let due: { at: number; bank: number }[] = [];
  let losses: { at: number; bank: number; left: number }[] = [];
  const fallen = new Set<number>();
  const system = () => sheet(CUSHIONS[cushion]);

  const breaks = (bank: number) => {
    banks[bank].standing = false;
    fallen.add(bank);
    for (const t of threads) {
      if (t.spun <= 0 || t.cut < NEVER || (t.lender !== bank && t.borrower !== bank)) continue;
      t.cut = now;
      t.loss = t.borrower === bank && banks[t.lender].standing;
    }
    const left = cushionsLeft(nets[links], fallen, system());
    nets[links].lends.forEach((loans, i) => { if (loans.includes(bank)) losses.push({ at: now + LOSS, bank: i, left: left[i] }); });
  };

  const show = {
    banks, threads,
    get wrecks() { return wrecks; },
    get now() { return now; },
    get links() { return LINKS[links]; },
    get cushion() { return CUSHIONS[cushion]; },
    get fallen() { return fallen.size; },
    get busy() { return due.length > 0; },
    get net() { return nets[links]; },
    blow(bank: number, at = now) { Object.assign(banks[bank], { standing: true, blown: at, oil: 0, aim: CUSHIONS[cushion] }); },
    /** Knock a bank out. Returns the rounds of failure that follow. */
    shock(bank: number) {
      // Globes already cracking will break; anything later is worked out afresh
      due = due.filter((d) => d.bank !== bank && d.at - now < CRACK);
      wrecks = wrecks.filter((w) => w.at <= now || due.some((d) => d.bank === w.bank));
      const gone = [...fallen, ...due.map((d) => d.bank)];
      const rounds = failuresAfter(nets[links], gone, bank, system());
      const beat = rounds.length > 9 ? 1.12 : 1.3;
      const start = Math.max(now + CRACK, ...due.map((d) => d.at));
      banks[bank].aim = 0;
      rounds.forEach((round, r) => round.forEach((b) => {
        const at = start + r * beat + (r ? rng() * 0.3 : 0);
        due.push({ at, bank: b });
        wrecks.push({ bank: b, at, fade: NEVER });
      }));
      return rounds;
    },
    /** Blow new globes where the old ones hung, and make every loan again */
    mend(quick = false) {
      for (const d of due) if (banks[d.bank].standing) wrecks = wrecks.filter((w) => w.bank !== d.bank || w.at <= now);
      due = [];
      losses = [];
      for (const w of wrecks) w.fade = Math.min(w.fade, now + rng() * 0.6);
      const order = [...fallen];
      for (const b of order) show.blow(b, now + 0.3 + rng() * (quick ? 0.5 : Math.min(3, 0.6 + order.length * 0.05)));
      for (const b of banks) if (b.standing) b.aim = CUSHIONS[cushion];
      for (const t of threads) if (t.cut < NEVER) { t.cut = NEVER; t.spun = 0; }
      fallen.clear();
    },
    setLinks(step: number) { links = Math.min(LINKS.length - 1, Math.max(0, step)); show.mend(true); },
    setCushion(step: number) { cushion = step; show.mend(true); },
    advance(dt: number) {
      now += dt;
      for (const d of due) if (d.at <= now) breaks(d.bank);
      due = due.filter((d) => d.at > now);
      for (const l of losses) if (l.at <= now) banks[l.bank].aim = Math.min(banks[l.bank].aim, l.left);
      losses = losses.filter((l) => l.at > now);
      wrecks = wrecks.filter((w) => now < w.fade + 1.7);
      for (const b of banks) {
        if (grown(b, now) < 0.7) { b.oil = 0; continue; }
        const goal = Math.max(0, b.aim);
        b.oil += Math.sign(goal - b.oil) * Math.min(Math.abs(goal - b.oil), dt * (goal > b.oil ? 0.03 : 0.16));
      }
      for (const t of threads) {
        if (t.cut < NEVER) continue;
        const wanted = t.from <= links && [t.lender, t.borrower].every((b) => banks[b].standing && grown(banks[b], now) > 0.6);
        t.spun = Math.min(1, Math.max(0, t.spun + dt * (wanted ? 0.9 : -2)));
      }
    },
  };
  show.blow(FIRST, -5);
  return show;
}
