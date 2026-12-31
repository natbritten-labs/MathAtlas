import type { Count, DishRule } from '@/lib/social-choice/enamel';
import { CSS, NAMES, RULES } from './words';

/** The choice of rule and the count of a crowd, at the foot of the picture, and the dark behind all the words */
export function createPanel(container: HTMLElement, small: boolean, choose: (rule: DishRule) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(42rem,108vw) 10rem at 50% max(6.6rem,calc(7.5svh + 2.7rem)),rgb(6 4 9/.72),rgb(6 4 9/.52) 50%,rgb(6 4 9/.18) 78%,transparent)');
  shade.setAttribute('aria-hidden', 'true');
  const text = 'font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(6 4 9),0 0 12px rgb(6 4 9)';
  const row = make(`position:absolute;display:flex;pointer-events:auto;${small ? 'left:0;right:0;bottom:4.1rem;justify-content:center;gap:.2rem' : 'right:1.5rem;bottom:1.25rem;gap:.4rem'};${text};transition:opacity 1.2s;opacity:0;visibility:hidden`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'How the votes are counted');
  const buttons = RULES.map(([rule, name]) => {
    const b = make(`min-height:2.75rem;padding:0 ${small ? '.78rem' : '1.05rem'};border-radius:9rem;border:1px solid transparent;background:rgb(6 4 9/.62);color:inherit;font:inherit;${small ? 'font-size:.95rem;' : ''}cursor:pointer;transition:border-color .3s;white-space:nowrap`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => choose(rule));
    row.append(b);
    return { rule, b };
  });

  // On a phone the five stand side by side, to leave the dish clear
  const board = make(`position:absolute;pointer-events:none;${small ? 'left:50%;transform:translateX(-50%);bottom:7.2rem;width:min(23rem,96vw);padding:.3rem .5rem .4rem;font-size:.78rem' : 'left:4.5rem;bottom:1.5rem;width:16.5rem;padding:.55rem .85rem .6rem;font-size:.95rem'};border-radius:.9rem;background:rgb(6 4 9/.66);${text.replace('font:italic 1rem/1.35 Georgia,serif;', 'font-family:Georgia,serif;font-style:italic;line-height:1.3;')};transition:opacity .5s;opacity:0`);
  const head = make(`opacity:.72;margin-bottom:.15rem${small ? ';text-align:center' : ''}`);
  const list = make(small ? 'display:flex;gap:.45rem' : '');
  board.append(head, list);
  const lines = NAMES.map((name, i) => {
    const line = make(small ? 'flex:1;min-width:0;text-align:center;transition:opacity .4s' : 'display:flex;align-items:center;gap:.5rem;transition:opacity .4s');
    const label = make(small ? '' : 'width:4.6rem');
    const track = make(`${small ? 'margin-top:.1rem' : 'flex:1'};height:.34rem;border-radius:9rem;background:rgb(255 255 255/.10);overflow:hidden`);
    const bar = make(`height:100%;width:0;border-radius:9rem;background:${CSS[i]};transition:width .5s`);
    const value = make(`font-variant-numeric:lining-nums tabular-nums${small ? '' : ';width:2.6rem;text-align:right'}`);
    label.textContent = name[0].toUpperCase() + name.slice(1);
    track.append(bar);
    line.append(...(small ? [label, value, track] : [label, track, value]));
    list.append(line);
    return { line, label, bar, value };
  });
  container.append(shade, board, row);

  return {
    show() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    mark(rule: DishRule) {
      for (const { rule: r, b } of buttons) {
        b.style.borderColor = r === rule ? 'rgb(232 200 140/.75)' : 'transparent';
        b.setAttribute('aria-pressed', String(r === rule));
      }
    },
    /** Show one row of a count, or nothing */
    board(rule: DishRule, count: Count | null, turn: number) {
      board.style.opacity = count ? '1' : '0';
      if (!count) return;
      const values = count.rows[turn];
      const over = turn === count.rows.length - 1;
      head.textContent = { plurality: 'First choices', irv: `Round ${turn + 1} of ${count.rows.length}`, borda: 'Points a voter, out of 4', condorcet: 'Rivals beaten, out of 4' }[rule];
      const full = rule === 'borda' || rule === 'condorcet' ? 4 : 1;
      lines.forEach(({ line, label, bar, value }, i) => {
        const v = values[i];
        line.style.opacity = v < 0 ? '.38' : '1';
        label.style.color = over && i === count.winner ? 'rgb(255 218 150)' : 'inherit';
        bar.style.width = `${Math.max(0, (100 * v) / full)}%`;
        value.textContent = v < 0 ? 'out' : full === 1 ? `${Math.round(100 * v)}%` : rule === 'borda' ? v.toFixed(2) : String(v);
      });
    },
    dispose() { shade.remove(); board.remove(); row.remove(); },
  };
}
