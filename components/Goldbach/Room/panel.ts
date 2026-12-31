export interface Tag { key: string; text: string; x: number; y: number; clear: number; size?: number; tint?: string; plate?: boolean }
export type Band = 0 | 3 | 5 | 7;
interface Asks { another(): void; typed(text: string): void; band(b: Band): void }

const BANDS: [Band, string][] = [[0, 'All'], [3, '3'], [5, '5'], [7, '7']];

/** The numbers beside the grains, the words and buttons at the foot, and a little dark behind all of them */
export function createPanel(container: HTMLElement, small: boolean, asks: Asks) {
  const make = <T extends HTMLElement = HTMLElement>(style: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = style;
    return e;
  };
  const dark = '3 7 18';
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(38rem,112vw) 9rem at 50% max(7.6rem,calc(7.5svh + 3.4rem)),rgb(${dark}/.42),rgb(${dark}/.28) 48%,rgb(${dark}/.08) 78%,transparent),linear-gradient(to top,rgb(${dark}/.88),rgb(${dark}/.6) ${small ? '9.5rem' : '5.4rem'},transparent ${small ? '16rem' : '11rem'})`);
  const tags = make(`position:absolute;inset:0;overflow:hidden;pointer-events:none;font:italic 1.05rem/1 Georgia,serif;font-variant-numeric:lining-nums;color:#fffaf0;text-shadow:0 0 3px rgb(${dark}),0 0 6px rgb(${dark}),0 0 12px rgb(${dark})`);
  for (const e of [veil, tags]) e.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;left:0;right:0;bottom:${small ? '4.3rem' : '1.45rem'};padding:0 ${small ? '.75rem' : '1.6rem 0 4.9rem'};display:flex;gap:${small ? '.6rem' : '2rem'};flex-direction:${small ? 'column' : 'row'};align-items:${small ? 'center' : 'end'};justify-content:space-between;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.92);text-shadow:0 0 3px rgb(${dark}),0 0 10px rgb(${dark});font-variant-numeric:lining-nums`);
  const readout = make(small ? 'text-align:center;min-height:2.7em' : 'max-width:26rem');
  const [first, second] = [make(''), make('color:rgb(255 214 158);font-size:.92rem')];
  readout.append(first, second);

  const row = make(`display:flex;flex-wrap:wrap;align-items:center;justify-content:${small ? 'center' : 'flex-end'};gap:.5rem .45rem;max-width:${small ? '100%' : '25.5rem'};transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const look = `min-height:2.15rem;min-width:2.5rem;padding:.25rem .8rem;border-radius:99px;border:1px solid rgb(255 255 255/.26);background:rgb(${dark}/.66);color:inherit;font:inherit;pointer-events:auto;`;
  const button = (text: string, press: () => void) => {
    const b = make<HTMLButtonElement>(look + 'cursor:pointer;transition:border-color .3s', 'button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', press);
    return b;
  };
  const form = make<HTMLFormElement>('display:flex;margin:0;pointer-events:auto', 'form');
  const box = make<HTMLInputElement>(`${look}width:${small ? '11.6rem' : '12rem'};user-select:text`, 'input');
  // 16px, so that a phone does not zoom in on it
  box.style.fontSize = '1rem';
  box.inputMode = 'numeric';
  box.autocomplete = 'off';
  box.placeholder = 'Type an even number';
  box.enterKeyHint = 'go';
  box.setAttribute('aria-label', 'An even number of your own');
  form.append(box);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!box.value.trim()) return;
    asks.typed(box.value);
    box.value = '';
    box.blur();
  });
  const bands = make('display:flex;align-items:center;gap:.35rem');
  bands.setAttribute('role', 'group');
  bands.setAttribute('aria-label', 'Light the multiples of');
  const choices = BANDS.map(([b, name]) => { const e = button(name, () => asks.band(b)); bands.append(e); return { b, e }; });
  bands.prepend(small ? 'Multiples of' : 'Light multiples of');
  bands.append(choices[0].e); // the numbers first, then all
  row.append(button('Another number', asks.another), form, bands);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) row.addEventListener(type, (e) => e.stopPropagation());
  foot.append(readout, row);
  container.append(veil, tags, foot);

  const labels = new Map<string, HTMLElement>();
  const write = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    show() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    tell(one: string, two = '') { write(first, one); write(second, two); },
    mark(band: Band) {
      for (const { b, e } of choices) {
        e.setAttribute('aria-pressed', String(b === band));
        e.style.borderColor = b === band ? 'rgb(255 206 140/.95)' : 'rgb(255 255 255/.26)';
      }
    },
    label(shown: Tag[]) {
      const width = container.clientWidth;
      for (const [k, e] of labels) if (!shown.some((s) => s.key === k)) { e.remove(); labels.delete(k); }
      for (const { key: k, text, x, y, clear, size = 1, tint = '', plate } of shown) {
        let e = labels.get(k);
        if (!e) { e = make('position:absolute;left:0;top:0;white-space:nowrap'); tags.append(e); labels.set(k, e); }
        write(e, text);
        e.style.color = tint;
        if (plate) e.style.cssText += `;padding:.3rem .65rem;border-radius:99px;background:rgb(${dark}/.72)`;
        const half = (e.offsetWidth * size) / 2 + 8;
        const at = Math.min(Math.max(x, half), Math.max(half, width - half));
        e.style.transform = `translate(${at.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${size})`;
        e.style.opacity = clear.toFixed(2);
      }
    },
    dispose() { for (const e of [veil, tags, foot]) e.remove(); },
  };
}
