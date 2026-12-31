export type Press = 'near' | 'far' | 'pairs' | 'view';
export interface PanelEvents {
  press(which: Press): void;
  /** The finger stays on the button for coming closer, or for going back */
  hold(way: -1 | 0 | 1): void;
}

const INK = '4 7 14';
const TEXT = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;

/** Figures and buttons at the foot of the picture, and small signs beside the gates */
export function createPanel(container: HTMLElement, tall: boolean, note: string, events: PanelEvents) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const ground = tall
    ? `linear-gradient(to top,rgb(${INK}/.94) 7.5rem,rgb(${INK}/.74) 11rem,rgb(${INK}/.3) 14rem,transparent 17rem)`
    : `linear-gradient(to top,rgb(${INK}/.86) 2rem,rgb(${INK}/.55) 4.8rem,transparent 8.5rem)`;
  const foot = make(`position:absolute;inset:0;pointer-events:none;background:${ground};transition:opacity 1.2s;opacity:0`);
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,135vw) 10.5rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.74),rgb(${INK}/.5) 55%,transparent)`);
  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:7.7rem;text-align:center' : 'left:4.75rem;bottom:1.1rem'};${TEXT};color:rgb(255 240 222/.95);transition:opacity .8s;opacity:0`);
  const main = make('font-size:1.2rem;line-height:1.4');
  const below = make('font-style:italic;font-size:.95rem;line-height:1.4;color:rgb(255 240 222/.7)');
  const small = make('font-style:italic;font-size:.82rem;line-height:1.5;color:rgb(255 240 222/.6)');
  small.textContent = note;
  figures.append(main, below, small);

  const row = make(`position:absolute;display:flex;${tall ? 'left:0;right:0;bottom:4.35rem;justify-content:center;gap:.3rem' : 'right:1.6rem;bottom:1.2rem;gap:.5rem'};transition:opacity 1.2s;opacity:0;visibility:hidden`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The path');
  const button = (which: Press, way: -1 | 0 | 1) => {
    const b = make(`min-height:2.75rem;padding:0 ${tall ? '.78rem' : '1.05rem'};border-radius:9rem;border:1px solid rgb(255 176 110/.34);background:rgb(${INK}/.74);color:rgb(255 242 226/.95);font:italic ${tall ? '.92rem' : '1rem'}/1 Georgia,serif;white-space:nowrap;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none`, 'button') as HTMLButtonElement;
    b.type = 'button';
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    if (way) {
      b.addEventListener('pointerdown', () => events.hold(way));
      for (const type of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(type, () => events.hold(0));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    b.addEventListener('click', () => events.press(which));
    row.append(b);
    return b;
  };
  const buttons = { near: button('near', 1), far: button('far', -1), pairs: button('pairs', 0), view: button('view', 0) };
  for (const e of [foot, shade, figures]) e.setAttribute('aria-hidden', 'true');
  container.append(foot, shade, figures, row);

  const signs = Array.from({ length: 24 }, () => {
    const e = make(`position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;${TEXT};padding:.02rem .42rem .1rem;border-radius:.45rem;background:rgb(${INK}/.5);opacity:0`);
    e.setAttribute('aria-hidden', 'true');
    container.append(e);
    return e;
  });
  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    showButtons() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    figures(first: string | null, second = '') {
      figures.style.opacity = foot.style.opacity = first === null ? '0' : '1';
      if (first === null) return;
      set(main, first);
      set(below, second);
    },
    buttons(texts: Record<Press, string | null>) {
      for (const [which, text] of Object.entries(texts)) {
        const b = buttons[which as Press];
        b.style.display = text === null ? 'none' : '';
        if (text !== null) set(b, text);
      }
    },
    /** A number beside a gate, above it unless there is no room */
    sign(i: number, text: string, x: number, y: number, seen: number, large: number, colour: string) {
      const e = signs[i];
      const shown = seen > 0.01 && x > 0 && x < container.clientWidth && y > container.clientHeight * 0.225 && y < container.clientHeight - (tall ? 190 : 100);
      e.style.opacity = shown ? seen.toFixed(3) : '0';
      if (!shown) return;
      set(e, text);
      e.style.fontSize = `${large}rem`;
      e.style.color = colour;
      e.style.transform = `translate(${Math.min(Math.max(6, x - e.offsetWidth / 2), container.clientWidth - e.offsetWidth - 6).toFixed(1)}px,${(y - e.offsetHeight).toFixed(1)}px)`;
    },
    dispose() { for (const e of [foot, shade, figures, row, ...signs]) e.remove(); },
  };
}
