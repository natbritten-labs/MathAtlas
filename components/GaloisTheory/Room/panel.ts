import { DEEP_ENOUGH } from '@/lib/galois/dance';
import { NAMES } from './words';

interface Controls { count(n: number): void; swap(k: number): void; nest(depth: number): void; wipe(): void }

/** The equation, who stands where, and the choice of dance, at the foot of the picture */
export function createPanel(container: HTMLElement, small: boolean, colours: readonly string[], on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const ink = '11 7 10';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgb(${ink}/.88),${small ? `rgb(${ink}/.72) 11rem,transparent 17rem` : `rgb(${ink}/.42) 5rem,transparent 9rem`}),radial-gradient(min(44rem,130vw) 10rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${ink}/.62),rgb(${ink}/.40) 50%,rgb(${ink}/.10) 80%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.3rem;flex-direction:column;gap:.5rem;align-items:center;text-align:center' : 'left:4.75rem;right:1.6rem;bottom:1.15rem;justify-content:space-between;align-items:flex-end'};pointer-events:none;font:italic ${small ? '.95rem' : '1rem'}/1.4 Georgia,serif;color:rgb(255 255 255/.92);text-shadow:0 0 3px rgb(${ink}),0 0 12px rgb(${ink})`);
  const facts = make('font-variant-numeric:tabular-nums lining-nums;transition:opacity .9s;opacity:0');
  const sum = make(`font-size:${small ? '1.02rem' : '1.15rem'}`);
  const who = make('opacity:.78');
  facts.append(sum, who);
  const box = make(`display:flex;flex-direction:column;gap:.45rem;align-items:${small ? 'center' : 'flex-end'};opacity:0;visibility:hidden;transition:opacity 1.1s`);

  const row = (name: string) => {
    const r = make('display:flex;gap:.4rem;align-items:center;white-space:nowrap');
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    box.append(r);
    return r;
  };
  const lead = (words: string) => { const s = make('margin-right:.15rem', 'span'); s.textContent = words; return s; };
  const button = (words: string, name: string, act: () => void, round = false) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;${round ? 'width:2.75rem;padding:0' : `padding:0 ${small ? '.8rem' : '1rem'}`};border-radius:9rem;border:1px solid rgb(255 255 255/.2);background:rgb(${ink}/.66);color:inherit;font:inherit;cursor:pointer;pointer-events:auto;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', name);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', act);
    return b;
  };
  const first = row('Number of dancers');
  const counts = [2, 3, 4, 5].map((n) => button(`${n}`, `${n} dancers`, () => on.count(n), true));
  first.append(lead('Dancers'), ...counts);
  const second = small ? row('Swap the middle place with another') : first;
  const swaps = [0, 1, 2, 3].map((k) => {
    const b = button('', `Swap the middle place and the ${NAMES[k + 1]} place`, () => on.swap(k), true);
    b.append(make(`width:1.05rem;height:1.05rem;margin:auto;border-radius:9rem;background:${colours[k + 1]};pointer-events:none`, 'span'));
    (b.firstChild as HTMLElement).style.display = 'block';
    return b;
  });
  const gap = lead('Swap the middle with');
  if (!small) gap.style.marginLeft = '1rem';
  second.append(gap, ...swaps);
  const third = row('Loops inside loops');
  const nests = [['once', 1], ['twice', 2], [small ? '3 times' : 'three times', 3]].map(([words, d]) => button(`${words}`, `Nest the loops ${words}`, () => on.nest(d as number)));
  third.append(lead(small ? 'Nest' : 'Nest the loops'), ...nests, button(small ? 'Wipe' : 'Wipe the floor', 'Wipe the floor', on.wipe));
  foot.append(facts, box);
  const aloud = make('position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)');
  aloud.setAttribute('aria-live', 'polite');
  container.append(shade, foot, aloud);

  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    foot,
    showFacts() { facts.style.opacity = '1'; },
    showControls() { box.style.opacity = '1'; box.style.visibility = 'visible'; },
    tell(equation: string, standing: string) { set(sum, equation); set(who, standing); },
    read() { set(aloud, `${sum.textContent}. ${who.textContent}.`); },
    count(n: number) {
      counts.forEach((b, i) => { b.style.borderColor = i + 2 === n ? 'rgb(255 200 130/.8)' : 'rgb(255 255 255/.2)'; b.setAttribute('aria-pressed', String(i + 2 === n)); });
      swaps.forEach((b, k) => { b.style.display = k < n - 1 ? '' : 'none'; });
      // Past the depth that brings everyone home there is nothing more to see
      nests.forEach((b, i) => { b.disabled = i + 1 > DEEP_ENOUGH[n]; b.style.opacity = b.disabled ? '.35' : '1'; b.style.cursor = b.disabled ? 'default' : 'pointer'; });
    },
    dispose() { shade.remove(); foot.remove(); aloud.remove(); },
  };
}
