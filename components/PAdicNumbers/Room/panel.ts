import { type Prime, PRIMES } from '@/lib/p-adic-numbers/wheels';

const INK = '5 8 14';
const PALE = '238 240 244';
const GOLD = '236 190 112';

interface Doings { type(text: string): void; add(): void; times(): void; deeper(by: number): void; prime(p: Prime): void }

/** The chosen number and its digits, the box to type in and the buttons, all over the dark foot of the picture */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.95);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;
  const hidden = 'transition:opacity 1.2s;opacity:0;visibility:hidden';
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(44rem,130vw) ${tall ? 12 : 10}rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.62),rgb(${INK}/.4) 55%,transparent)`);
  veil.setAttribute('aria-hidden', 'true');
  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:10.5rem;text-align:center' : 'left:4.75rem;bottom:1.05rem'};${text};${hidden}`);
  const main = make('font-size:1.3rem;line-height:1.3');
  const below = make(`font-style:italic;font-size:.98rem;line-height:1.35;color:rgb(${PALE}/.78)`);
  figures.append(main, below);

  const controls = make(`position:absolute;display:flex;flex-direction:column;gap:.4rem;${tall ? 'left:.5rem;right:.5rem;bottom:4rem;align-items:center' : 'right:1.5rem;bottom:1rem;align-items:flex-end'};${text};${hidden}`);
  const round = `min-height:2.75rem;border-radius:9rem;border:1px solid rgb(${GOLD}/.34);background:rgb(${INK}/.78);color:rgb(${PALE}/.95);font:italic 1rem/1 Georgia,serif;font-variant-numeric:lining-nums;white-space:nowrap;touch-action:manipulation`;
  const button = (name: string, label: string, go: () => void, wide = tall ? .8 : 1.05) => {
    const b = make(`${round};min-width:2.75rem;padding:0 ${wide}rem;cursor:pointer`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', go);
    return b;
  };
  const row = (label: string) => {
    const r = make('display:flex;gap:.35rem;align-items:center');
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', label);
    controls.append(r);
    return r;
  };

  const first = row('The number');
  const input = make(`${round};width:${tall ? 6.4 : 7.4}rem;padding:0 1rem;font-style:normal;cursor:text`, 'input') as HTMLInputElement;
  Object.assign(input, { type: 'text', placeholder: tall ? '38 or 1/2' : '38, −7, 1/2', maxLength: 24, autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' });
  input.setAttribute('aria-label', 'A whole number or a simple fraction. Press Enter to find it.');
  const send = () => { on.type(input.value); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
  const times = button('×5', 'Multiply by 5', on.times);
  first.append(input, button('Find', 'Find this number', send), button('+1', 'Add 1', on.add), times);

  const second = row('The prime, and how deep to look');
  const primes = PRIMES.map((p) => { const b = button(`${p}`, `Prime ${p}`, () => on.prime(p), .5); second.append(b); return b; });
  second.append(make('width:.3rem'), button('Deeper', 'Go deeper', () => on.deeper(1), .8), button('Back', 'Come back out', () => on.deeper(-1), .8));
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) controls.addEventListener(type, (e) => e.stopPropagation());

  const tag = () => {
    const e = make(`position:absolute;left:0;top:0;pointer-events:none;padding:.1rem .55rem .16rem;border-radius:9rem;background:rgb(${INK}/.74);${text};font-size:.95rem;line-height:1.3;white-space:nowrap;opacity:0;transition:opacity .35s`);
    e.setAttribute('aria-hidden', 'true');
    return e;
  };
  const tags = [tag(), tag()];
  container.append(veil, ...tags, figures, controls);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const show = (e: HTMLElement) => { e.style.opacity = '1'; e.style.visibility = 'visible'; };
  return {
    showFigures: () => show(figures),
    showControls: () => show(controls),
    tell(number: string, digits: string) { put(main, number); put(below, digits); },
    mark(p: Prime) {
      PRIMES.forEach((q, i) => {
        primes[i].setAttribute('aria-pressed', String(p === q));
        primes[i].style.borderColor = `rgb(${GOLD}/${p === q ? .95 : .3})`;
      });
      put(times, `×${p}`);
      times.setAttribute('aria-label', `Multiply by ${p}`);
    },
    /** A name beside a point of light, or nothing */
    tag(which: 0 | 1, name: string, at: { x: number; y: number } | null) {
      const e = tags[which];
      const inside = at && at.x > 0 && at.x < container.clientWidth && at.y > container.clientHeight * (tall ? 0.24 : 0.2) && at.y < container.clientHeight * (tall ? 0.74 : 0.88);
      e.style.opacity = inside ? '1' : '0';
      if (!at || !inside) return;
      put(e, name);
      const wide = e.offsetWidth;
      const left = at.x + 12 + wide > container.clientWidth - 6 ? at.x - 12 - wide : at.x + 12;
      e.style.transform = `translate(${left.toFixed(1)}px,${(at.y - 30).toFixed(1)}px)`;
    },
    dispose() { for (const e of [veil, ...tags, figures, controls]) e.remove(); },
  };
}
