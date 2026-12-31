import type { Way } from '@/lib/codes/photograph';
import { COSTS, NAMES, noiseLine, rowsOf, wrongLine } from './words';

const SERIF = 'Georgia,serif';
const DARK = 'rgb(3 4 9/.82)';
const WAYS = Object.keys(NAMES) as Way[];

const make = (css: string, text = '') => {
  const e = document.createElement('div');
  e.style.cssText = css;
  e.textContent = text;
  return e;
};

/** The dark behind the words, the noise, the choice of sending, and the credit */
export function createPanel(container: HTMLElement, choose: (way: Way) => void) {
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(36rem,100vw) 9.5rem at 50% max(7.2rem,calc(7.5svh + 3.2rem)),rgb(3 4 9/.86),rgb(3 4 9/.74) 45%,rgb(3 4 9/.36) 72%,transparent),linear-gradient(to top,rgb(3 4 9/.78),rgb(3 4 9/.45) calc(clamp(8rem,16.2rem - 9vw,14rem)*.43),transparent clamp(8rem,16.2rem - 9vw,14rem))');
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;inset:auto 0 0 0;pointer-events:none;font:italic 1rem/1.4 ${SERIF};font-variant-numeric:lining-nums;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(3 4 9),0 0 12px rgb(3 4 9);transition:opacity 1.4s;opacity:0`);
  const gauge = make('position:absolute;text-align:center');
  const said = make('');
  const track = make('position:relative;height:1px;margin:.75rem auto .7rem;width:15rem;background:rgb(255 255 255/.3)');
  const knob = make('position:absolute;top:-5px;width:11px;height:11px;margin-left:-5.5px;border-radius:99px;background:#ffd9a0;box-shadow:0 0 12px rgb(255 190 110/.6)');
  track.append(knob);
  const result = make('font-size:.92rem;color:rgb(255 255 255/.66)');
  gauge.append(said, track, result);
  const choice = make('position:absolute;display:flex;gap:.45rem;justify-content:center');
  const buttons = WAYS.map((way) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = NAMES[way];
    button.title = COSTS[way];
    button.style.cssText = `pointer-events:auto;cursor:pointer;white-space:nowrap;border-radius:99px;padding:.32rem .8rem;background:${DARK};border:1px solid rgb(255 255 255/.16);font:inherit;font-size:.92rem;color:inherit;transition:border-color .4s`;
    // The room itself listens for presses and keys, and these are not meant for it
    for (const type of ['pointerdown', 'pointerup', 'keydown']) button.addEventListener(type, (e) => e.stopPropagation());
    button.addEventListener('click', () => choose(way));
    choice.append(button);
    return button;
  });
  const credit = make('position:absolute;font-size:.74rem;color:rgb(255 255 255/.5)', 'Ascraeus Mons, seen by Mariner 9. Photograph: NASA/JPL');
  foot.append(gauge, choice, credit);
  container.append(shade, foot);
  let was = '';
  return {
    show() { foot.style.opacity = '1'; },
    place(wide: boolean) {
      gauge.style.cssText += wide ? ';left:2.5rem;right:auto;bottom:1.35rem;text-align:left' : ';left:0;right:0;bottom:8.1rem;text-align:center';
      track.style.margin = wide ? '.7rem 0 .65rem' : '.75rem auto .7rem';
      choice.style.cssText += wide ? ';right:2.5rem;left:auto;bottom:2.9rem' : ';left:0;right:0;bottom:4.9rem';
      credit.style.cssText += wide ? ';right:2.6rem;left:auto;bottom:1.35rem;text-align:right' : ';left:0;right:0;bottom:.5rem;text-align:center';
    },
    tell(way: Way, noise: number, most: number, wrong: Record<Way, number>) {
      const line = wrongLine(way, wrong);
      const key = `${way}${noise}${line}`;
      if (key === was) return;
      was = key;
      said.textContent = noiseLine(noise);
      result.textContent = line;
      knob.style.left = `${(100 * noise) / most}%`;
      buttons.forEach((b, i) => {
        b.style.borderColor = WAYS[i] === way ? 'rgb(255 217 160/.85)' : 'rgb(255 255 255/.16)';
        b.setAttribute('aria-pressed', String(WAYS[i] === way));
      });
    },
    dispose() { shade.remove(); foot.remove(); },
  };
}

/** A small card beside a lamp: its flashes as they were sent, as they were read, and what was made of them */
export function createCard(container: HTMLElement) {
  const ring = make('position:absolute;left:0;top:0;width:26px;height:26px;margin:-13px;border-radius:99px;border:1.5px solid #fff;box-shadow:0 0 0 3px rgb(3 4 9/.55),inset 0 0 0 2px rgb(3 4 9/.4);pointer-events:none;opacity:0;transition:opacity .3s');
  const card = make(`position:absolute;left:0;top:0;display:flex;gap:1rem;pointer-events:none;padding:.65rem .85rem .75rem;border-radius:.7rem;background:rgb(3 4 9/.88);border:1px solid rgb(255 255 255/.12);font:italic .86rem/1.3 ${SERIF};font-variant-numeric:lining-nums;color:rgb(255 255 255/.8);opacity:0;transition:opacity .3s;white-space:nowrap`);
  for (const e of [ring, card]) e.setAttribute('aria-hidden', 'true');
  container.append(ring, card);
  let arrived: HTMLElement[] = [];
  return {
    show(dot: number, way: Way, received: ArrayLike<number>, grey: number) {
      const rows = rowsOf(dot, way, received, grey);
      const across = way === 'code' ? 8 : 6;
      const block = (title: string, bits: number[], marks: (j: number) => boolean) => {
        const box = make('');
        const grid = make(`display:grid;grid-template-columns:repeat(${across},9px);gap:3px;margin-top:.45rem`);
        const cells = bits.map((b, j) => {
          const c = make(`width:9px;height:9px;border-radius:99px;background:${b ? '#ffd08a' : '#2b55c8'};transition:opacity .25s;${marks(j) ? 'box-shadow:0 0 0 1.5px #ff4030;' : ''}`);
          grid.append(c);
          return c;
        });
        box.append(make('', title), grid);
        card.append(box);
        return cells;
      };
      card.replaceChildren();
      block('Sent', rows.sent, () => false);
      arrived = block('Read', rows.received, (j) => rows.received[j] !== rows.sent[j]);
      block(way === 'code' ? 'Nearest pattern' : way === 'repeat' ? 'Majority' : 'Taken as', rows.read, (j) => rows.read[j] !== rows.sent[j]);
      ring.style.opacity = card.style.opacity = '1';
    },
    /** Only the flashes that have landed so far */
    landed(n: number) { arrived.forEach((c, j) => { c.style.opacity = j < n ? '1' : '.12'; }); },
    move(x: number, y: number, w: number, h: number, space: number) {
      ring.style.transform = `translate(${x}px,${y}px) scale(${Math.max(1, space / 26)})`;
      const [cw, ch] = [card.offsetWidth, card.offsetHeight];
      const left = x + 30 + cw < w - 12 ? x + 30 : x - 30 - cw;
      const narrow = left < 12;
      const at = narrow ? Math.min(w - cw - 8, Math.max(8, x - cw / 2)) : left;
      const top = narrow ? (y - 30 - ch > 0.27 * h ? y - 30 - ch : y + 30) : Math.min(h - ch - 130, Math.max(0.25 * h, y - ch / 2));
      card.style.transform = `translate(${at}px,${top}px)`;
    },
    hide() { ring.style.opacity = card.style.opacity = '0'; },
    dispose() { ring.remove(); card.remove(); },
  };
}
