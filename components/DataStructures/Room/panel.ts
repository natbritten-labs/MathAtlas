/** The numbers beside the tree, the words and buttons at its foot, and a little dark behind all the words */
export function createPanel(container: HTMLElement, small: boolean, pick: (balanced: boolean) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const veil = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(34rem,100vw) 8.4rem at 50% max(7.4rem,calc(7.5svh + 3.3rem)),rgb(3 6 16/.66),rgb(3 6 16/.5) 45%,rgb(3 6 16/.2) 72%,transparent),linear-gradient(to top,rgb(3 6 16/.62),rgb(3 6 16/.32) 5rem,transparent 9rem)');
  const tags = make('position:absolute;inset:0;overflow:hidden;pointer-events:none;font:italic 1.15rem/1 Georgia,serif;font-variant-numeric:lining-nums;color:#fff3e2;text-shadow:0 0 3px rgb(3 6 16),0 0 7px rgb(3 6 16),0 0 14px rgb(3 6 16)');
  for (const e of [veil, tags]) e.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;left:0;right:0;bottom:${small ? '4.4rem' : '1.55rem'};padding:0 ${small ? '1rem' : '1.6rem 0 5rem'};display:flex;gap:${small ? '.5rem' : '2rem'};flex-direction:${small ? 'column' : 'row'};align-items:center;justify-content:space-between;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(3 6 16),0 0 12px rgb(3 6 16);font-variant-numeric:lining-nums tabular-nums`);
  const readout = make(`${small ? 'text-align:center;min-height:2.7em' : 'max-width:26rem;min-height:2.7em;display:flex;flex-direction:column;justify-content:flex-end'}`);
  const [first, second] = [make(''), make('color:rgb(255 214 160/.95)')];
  readout.append(first, second);
  const row = make('display:flex;align-items:center;gap:.45rem;transition:opacity 1.2s;opacity:0;visibility:hidden');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Whether the tree turns its branches over to stay in balance');
  const buttons = [true, false].map((balanced) => {
    const b = make('min-width:2.8rem;padding:.3rem .8rem;border-radius:99px;border:1px solid rgb(255 255 255/.22);background:rgb(3 6 16/.45);color:inherit;font:inherit;cursor:pointer;pointer-events:auto', 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = balanced ? 'Kept in balance' : 'Never turned';
    b.addEventListener('click', () => pick(balanced));
    return b;
  });
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) row.addEventListener(type, (e) => e.stopPropagation());
  row.append(...buttons);
  foot.append(readout, row);
  container.append(veil, tags, foot);
  const labels = new Map<number, HTMLElement>();
  const write = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    show() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    tell(tree: string, search = '') { write(first, tree); write(second, search); },
    mark(balanced: boolean) {
      buttons.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(balanced === (i === 0)));
        b.style.borderColor = balanced === (i === 0) ? 'rgb(255 196 150/.95)' : 'rgb(255 255 255/.22)';
      });
    },
    /** Numbers beside their blossoms: the number, where in pixels, how clear, and whether it is the one searched for */
    label(shown: { key: number; x: number; y: number; clear: number; chosen: boolean }[]) {
      for (const [key, e] of labels) if (!shown.some((s) => s.key === key)) { e.remove(); labels.delete(key); }
      for (const { key, x, y, clear, chosen } of shown) {
        let e = labels.get(key);
        if (!e) {
          e = make('position:absolute;left:0;top:0;white-space:nowrap');
          e.textContent = key.toLocaleString('en');
          tags.append(e);
          labels.set(key, e);
        }
        e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${chosen ? 1.3 : 1})`;
        e.style.opacity = clear.toFixed(2);
      }
    },
    dispose() { for (const e of [veil, tags, foot]) e.remove(); },
  };
}
