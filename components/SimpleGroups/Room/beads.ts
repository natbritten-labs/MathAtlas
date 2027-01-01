import { STONES } from './words';

const NS = 'http://www.w3.org/2000/svg';
/** Light, middle and dark of each stone, and the mark that tells it apart without its colour */
const PAINT = [['#fff0c0', '#d99a35', '#6e4210'], ['#f0605a', '#7d0d16', '#2a0206'], ['#7c9cf0', '#1d3c9e', '#070f36'], ['#8fe0b2', '#1f8a5c', '#06301f'], ['#ffffff', '#e2d9cc', '#8d8278']];
const MARKS = [
  '<circle r="5" fill="none" stroke="#5c360c" stroke-width="1"/><circle r="2" fill="#5c360c"/>',
  '<path d="M0-7V7M-7 0H7M-5-5L5 5M5-5L-5 5" stroke="#ff8a78" stroke-width=".8"/>',
  '<g fill="#ffd98a"><circle cx="-3" cy="2" r="1.1"/><circle cx="3" cy="-3" r="1.3"/><circle cx="4" cy="4" r=".9"/><circle cx="-4" cy="-4" r=".8"/></g>',
  '<path d="M-9-2Q0-8 9-2M-9.500 2Q0-4 9.500 2M-8 6Q0 0 8 6" fill="none" stroke="#073a26" stroke-width="1.5"/>',
  '<path d="M-8-3Q-2 1 8-4M-8 3Q0 7 8 2" fill="none" stroke="#a9b8c9" stroke-width="1"/>',
];
const X = (place: number) => 20 + place * 42;

/** Five beads above, the same five below where the turn left them, and a thread from each to itself */
export function createBeads(calm: boolean) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 208 88');
  svg.setAttribute('role', 'img');
  const defs = PAINT.map(([a, b, c], k) => `<radialGradient id="sg-bead-${k}" cx=".36" cy=".30" r=".78"><stop offset="0" stop-color="${a}"/><stop offset=".42" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('');
  const bead = (k: number, x: number, y: number) => `<g transform="translate(${x} ${y})"><circle r="11.500" fill="#0b0605"/><circle r="10.500" fill="url(#sg-bead-${k})"/><g opacity=".8">${MARKS[k]}</g><ellipse cx="-3.400" cy="-4.600" rx="2.600" ry="1.700" fill="#fff" opacity=".75"/></g>`;
  return {
    svg,
    /** `before` has the cube at each place; `to` says where each place is sent */
    set(before: readonly number[], to: readonly number[]) {
      const thread = (from: number) => {
        const d = `M${X(from)} 14C${X(from)} 46 ${X(to[from])} 42 ${X(to[from])} 74`;
        return `<path d="${d}" fill="none" stroke="#0b0605" stroke-width="6.500"/><path class="t" pathLength="1" d="${d}" fill="none" stroke="${PAINT[before[from]][before[from] === 1 ? 0 : 1]}" stroke-width="2.800" stroke-linecap="round"/>`;
      };
      const places = [0, 1, 2, 3, 4];
      svg.innerHTML = `<defs>${defs}</defs>${places.map(thread).join('')}${places.map((i) => bead(before[i], X(i), 14)).join('')}<g class="after">${places.map((i) => bead(before[i], X(to[i]), 74)).join('')}</g>`;
      svg.setAttribute('aria-label', `Before, the places hold ${before.map((k) => STONES[k]).join(', ')}. After, they hold ${places.map((p) => STONES[before[to.indexOf(p)]]).join(', ')}.`);
      if (calm) return;
      svg.querySelectorAll('.t').forEach((p) => p.animate([{ strokeDasharray: '0 1' }, { strokeDasharray: '1 0' }], { duration: 1500, easing: 'ease-in-out' }));
      svg.querySelector('.after')?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: 1900 });
    },
  };
}
