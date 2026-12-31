import { BLOCKS, lightThrough } from '@/lib/crypto/light-screens';

const block = (cells: readonly number[], x: number, kind: 'metal' | 'wall') => {
  const back = kind === 'metal' ? '#6d4a26' : '#1b1512';
  const spots = cells.map((open, k) => `<circle cx="${x + 15 + 30 * (k % 2)}" cy="${15 + 30 * (k >> 1)}" r="11.5" fill="${open ? '#ffc777' : kind === 'metal' ? '#5b3c1d' : '#241c17'}"/>`).join('');
  return `<rect x="${x}" width="60" height="60" rx="3" fill="${back}"/>${spots}`;
};

/** One dot taken apart: its four places on each screen, and what is left on the wall */
export function createCard(container: HTMLElement) {
  const card = document.createElement('div');
  card.setAttribute('aria-hidden', 'true');
  card.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;padding:.7rem .8rem .5rem;border-radius:.6rem;background:rgb(8 6 8/.88);border:1px solid rgb(255 214 150/.22);opacity:0;transition:opacity .35s;color:rgb(255 255 255/.85)';
  container.append(card);
  return {
    show(first: number, second: number, names: [string, string], x: number, y: number) {
      const [a, b] = [BLOCKS[first], BLOCKS[second]];
      const name = (text: string, at: number) => `<text x="${at}" y="80" text-anchor="middle">${text}</text>`;
      const sign = (text: string, at: number) => `<text x="${at}" y="37" text-anchor="middle" font-size="20">${text}</text>`;
      card.innerHTML = `<svg width="236" height="86" viewBox="0 0 236 86" fill="currentColor" font-family="Georgia,serif" font-style="italic" font-size="14">${block(a, 0, 'metal')}${sign('+', 74)}${block(b, 88, 'metal')}${sign('=', 162)}${block(lightThrough(a, b), 176, 'wall')}${name(names[0], 30)}${name(names[1], 118)}${name('Wall', 206)}</svg>`;
      const [w, h] = [card.offsetWidth, card.offsetHeight];
      const left = Math.min(container.clientWidth - w - 10, Math.max(10, x - w / 2));
      const top = y - h - 26 > container.clientHeight * 0.26 ? y - h - 26 : y + 26;
      card.style.transform = `translate(${left}px,${top}px)`;
      card.style.opacity = '1';
    },
    hide() { card.style.opacity = '0'; },
    dispose() { card.remove(); },
  };
}
