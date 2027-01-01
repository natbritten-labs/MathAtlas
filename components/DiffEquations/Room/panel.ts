import { CRITICAL, settledAgreement } from '@/lib/diff-equations/fireflies';
import { NOTE } from './words';

/** The most that the slider allows */
const MOST = 1.2;
const GOLD = 'rgb(255 224 130)';

/** The words, the dial and the slider that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: { heed(k: number): void; scatter(): void }) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(2 6 10),0 0 12px rgb(2 6 10);font-variant-numeric:lining-nums tabular-nums';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(44rem,125vw) ${small ? 11.5 : 9.6}rem at 50% max(6.4rem,calc(7.5svh + 2.6rem)),rgb(2 6 12/.62),rgb(2 6 12/.42) 55%,rgb(2 6 12/${small ? '.06' : '.14'}) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 16.5 : 10.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(2 6 10/.92),rgb(2 6 10/.66) 60%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  // ---- every firefly as a point on a circle, and how far they agree
  const card = make(`position:absolute;pointer-events:none;display:flex;align-items:center;gap:${small ? '.8rem' : '1rem'};${small ? 'left:1.2rem;right:1.2rem;bottom:10.3rem;justify-content:center' : 'left:4.6rem;bottom:1rem'};${text};opacity:0;transition:opacity 1.2s`);
  const side = small ? 60 : 104;
  const dial = make<HTMLCanvasElement>(`width:${side}px;height:${side}px;flex:none`, 'canvas');
  const sharp = Math.min(2, window.devicePixelRatio || 1) * 1;
  dial.width = dial.height = Math.round(side * Math.max(1.5, sharp));
  const g = dial.getContext('2d')!;
  const lines = make('min-width:0');
  const main = make(`font-size:${small ? '1rem' : '1.2rem'};line-height:1.35`);
  const second = make(`font-style:italic;font-size:${small ? '.84rem' : '.96rem'};line-height:1.35;color:rgb(255 255 255/.74)`);
  const third = make(`font-style:italic;font-size:${small ? '.74rem' : '.8rem'};line-height:1.4;color:rgb(255 255 255/.56)`);
  third.textContent = NOTE;
  lines.append(main, second);
  card.append(dial, lines);
  // On a phone it has a line to itself, so that more of the river is seen
  if (small) { third.style.cssText += ';position:absolute;left:0;right:0;top:calc(100% + .15rem);text-align:center;white-space:nowrap;font-size:.7rem'; card.append(third); }
  else lines.append(third);

  // ---- the slider, with the critical strength marked exactly
  const row = make(`position:absolute;display:flex;${small ? 'left:1.2rem;right:1.2rem;bottom:4.4rem;align-items:center;justify-content:space-between;gap:.9rem' : 'right:1.5rem;bottom:1.35rem;align-items:center;gap:1.4rem'};${text};font-style:italic;font-size:${small ? '.88rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The fireflies');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const label = make<HTMLLabelElement>(`display:flex;flex-direction:column;${small ? 'flex:1;min-width:0' : 'width:19rem'}`, 'label');
  const name = make('display:flex;justify-content:space-between;white-space:nowrap', 'span');
  const [what, much] = [make('', 'span'), make(`color:${GOLD}`, 'span')];
  what.textContent = small ? 'Heed one another' : 'How much they heed one another';
  name.append(what, much);
  const holder = make('position:relative;height:3rem', 'span');
  const input = make<HTMLInputElement>(`position:absolute;inset:0 0 auto 0;width:100%;height:1.9rem;margin:0;accent-color:${GOLD};cursor:pointer;touch-action:pan-y`, 'input');
  Object.assign(input, { type: 'range', min: '0', max: `${MOST}`, step: '0.02' });
  input.setAttribute('aria-label', `How much the fireflies heed one another. The critical value is ${CRITICAL.toFixed(2)}.`);
  input.addEventListener('input', () => on.heed(+input.value));
  guard(input);
  // The knob is 16 pixels wide, and its middle stops 8 short of either end
  const at = `calc(8px + (100% - 16px) * ${(CRITICAL / MOST).toFixed(4)})`;
  const tick = make(`position:absolute;left:${at};top:1.42rem;width:1px;height:.5rem;background:rgb(255 255 255/.75);pointer-events:none`, 'span');
  const mark = make(`position:absolute;left:${at};top:1.92rem;transform:translateX(-50%);font-size:.8rem;line-height:1;color:rgb(255 255 255/.76);white-space:nowrap;pointer-events:none`, 'span');
  mark.textContent = `critical, ${CRITICAL.toFixed(2)}`;
  holder.append(input, tick, mark);
  label.append(name, holder);
  const button = make<HTMLButtonElement>('min-height:2.75rem;padding:0 1rem;border-radius:9rem;border:1px solid rgb(255 255 255/.22);background:rgb(2 6 10/.60);color:inherit;font:inherit;cursor:pointer;white-space:nowrap', 'button');
  button.type = 'button';
  button.textContent = 'Startle all';
  button.addEventListener('click', on.scatter);
  guard(button);
  row.append(label, button);

  const equation = make(`position:absolute;pointer-events:none;left:50%;bottom:${small ? '6.4rem' : '5.4rem'};transform:translateX(-50%);${text};font-style:italic;font-size:${small ? '.98rem' : '1.3rem'};text-align:center;white-space:nowrap;line-height:1.5;opacity:0;transition:opacity 1.4s`);
  equation.innerHTML = `θ₁′ = ω₁ + <span style="color:${GOLD}">(K/2) sin(θ₂ − θ₁)</span><div style="font-size:.74em;color:rgb(255 255 255/.7)">change = own rhythm + <span style="color:${GOLD}">a little faster or slower</span></div>`;
  container.append(shade, foot, card, row, equation);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    equation(is: boolean) { equation.style.opacity = is ? '1' : '0'; },
    showDial() { for (const e of [card, foot]) e.style.opacity = '1'; },
    showControls() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    set(heed: number) {
      input.value = `${heed}`;
      put(much, heed.toFixed(2));
      input.setAttribute('aria-valuetext', `${heed.toFixed(2)}, ${heed > CRITICAL ? 'above' : heed < CRITICAL ? 'below' : 'at'} the critical value`);
      const r = settledAgreement(heed);
      put(second, heed <= CRITICAL ? 'An endless crowd would settle at 0' : `An endless crowd would settle at ${r.toFixed(2)}`);
    },
    draw(phase: Float64Array, bright: Float32Array, r: number, middle: number) {
      const s = dial.width, c = s / 2, R = c * 0.86, unit = s / side;
      g.clearRect(0, 0, s, s);
      g.lineWidth = unit;
      g.strokeStyle = 'rgba(255,255,255,.16)';
      g.beginPath(); g.arc(c, c, R * 0.80, 0, 7); g.stroke();
      // At the top of the circle an insect flashes
      g.strokeStyle = 'rgba(255,240,180,.75)';
      g.beginPath(); g.moveTo(c, c - R * 1.13); g.lineTo(c, c - R * 1.02); g.stroke();
      for (let i = 0; i < phase.length; i++) {
        const a = phase[i], q = R * (0.86 + 0.12 * ((i * 0.618034) % 1));
        const b = bright[i];
        g.fillStyle = b > 0.5 ? 'rgba(255,238,140,.85)' : b > 0.12 ? 'rgba(240,190,70,.55)' : 'rgba(150,190,190,.34)';
        g.fillRect(c + q * Math.sin(a) - unit * 0.5, c - q * Math.cos(a) - unit * 0.5, unit, unit);
      }
      g.strokeStyle = g.fillStyle = GOLD;
      g.lineWidth = 2 * unit;
      const [x, y] = [c + r * R * 0.80 * Math.sin(middle), c - r * R * 0.80 * Math.cos(middle)];
      g.beginPath(); g.moveTo(c, c); g.lineTo(x, y); g.stroke();
      g.beginPath(); g.arc(x, y, 3 * unit, 0, 7); g.fill();
      put(main, `Agreement ${r.toFixed(2)}`);
    },
    dispose() { for (const e of [shade, foot, card, row, equation]) e.remove(); },
  };
}
