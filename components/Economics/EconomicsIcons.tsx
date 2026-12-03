import type { EconomicsModuleId } from '@/lib/economics/atlas';

interface IconProps {
  className?: string;
  size?: number;
}

function Frame({ size, className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {children}
    </svg>
  );
}

/** The Economics Atlas mark: supply and demand crossing inside a coin */
export function EconomicsAtlasIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <circle cx="16" cy="16" r="13" className="fill-amber-500/10 stroke-amber-500" strokeWidth="1.6" />
      <path d="M 8 9 Q 15 17 24 23" className="stroke-sky-400" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 8 23 Q 17 15 24 9" className="stroke-orange-400" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2" className="fill-amber-200" />
    </Frame>
  );
}

/** Supply and demand: a falling and a rising curve meeting at equilibrium */
function SupplyAndDemandIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-amber-700 dark:stroke-amber-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 8 7 Q 14 17 26 23" className="stroke-sky-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 8 24 Q 18 17 26 6" className="stroke-orange-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 5 17 L 16.5 17 L 16.5 27" className="stroke-amber-500" strokeWidth="1" strokeDasharray="1.6 1.4" />
      <circle cx="16.5" cy="17" r="2.2" className="fill-amber-400" />
    </Frame>
  );
}

/** Consumer choice: a budget line touching the highest indifference curve */
function ConsumerChoiceIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-violet-700 dark:stroke-violet-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 6 6 L 27 26" className="stroke-violet-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 9 5 Q 11 20 28 21" className="stroke-violet-300/60" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M 11 4 Q 14 16.5 28 17" className="stroke-fuchsia-400" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16.4" cy="15.9" r="2.2" className="fill-fuchsia-300" />
    </Frame>
  );
}

/** Firms and markets: marginal cost rising through the bottom of average cost */
function FirmsAndMarketsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-emerald-700 dark:stroke-emerald-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 7 8 Q 16 26 27 10" className="stroke-emerald-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 7 20 Q 12 24 16 18 T 24 5" className="stroke-teal-300" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16.6" cy="17.3" r="2.2" className="fill-emerald-300" />
    </Frame>
  );
}

/** Emergent economies: a grid of agents sorting themselves into clusters */
function EmergentEconomiesIcon({ className = '', size = 32 }: IconProps) {
  const cells = ['aabbb', 'aabbb', 'aaabb', 'ab.bb', 'aaa.b'];
  return (
    <Frame size={size} className={className}>
      {cells.flatMap((row, j) =>
        [...row].map((c, i) =>
          c === '.' ? null : (
            <rect
              key={`${i}-${j}`}
              x={4 + i * 5}
              y={4 + j * 5}
              width="4"
              height="4"
              rx="1"
              className={c === 'a' ? 'fill-cyan-400' : 'fill-amber-400'}
            />
          )
        )
      )}
    </Frame>
  );
}

/** Social choice: three candidates chasing each other round a cycle */
function SocialChoiceIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 16 7 A 10 10 0 0 1 25 21" className="stroke-indigo-400" strokeWidth="1.6" />
      <path d="M 23 24 A 10 10 0 0 1 9 24" className="stroke-indigo-400" strokeWidth="1.6" />
      <path d="M 7 21 A 10 10 0 0 1 14 7" className="stroke-indigo-400" strokeWidth="1.6" />
      <circle cx="16" cy="6" r="3.2" className="fill-rose-400" />
      <circle cx="26" cy="23" r="3.2" className="fill-sky-400" />
      <circle cx="6" cy="23" r="3.2" className="fill-amber-300" />
    </Frame>
  );
}

/** Economic geography: Christaller's hexagons around a central town */
function EconomicGeographyIcon({ className = '', size = 32 }: IconProps) {
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  return (
    <Frame size={size} className={className}>
      <polygon points={hex(16, 16, 12)} className="fill-teal-500/10 stroke-teal-500" strokeWidth="1.4" />
      <polygon points={hex(16, 16, 6.5)} className="stroke-teal-300" strokeWidth="1.2" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle key={k} cx={16 + 12 * Math.cos((Math.PI / 3) * k)} cy={16 + 12 * Math.sin((Math.PI / 3) * k)} r="1.5" className="fill-teal-200" />
      ))}
      <circle cx="16" cy="16" r="2.6" className="fill-amber-300" />
    </Frame>
  );
}

/** Bubbles and panics: a price that soars and crashes */
function BubblesAndPanicsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 4 27 L 28 27" className="stroke-rose-700 dark:stroke-rose-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 4 23 L 8 22 L 11 20 L 14 17 L 17 12 L 19 7 L 21 5 L 22 14 L 24 21 L 28 22" className="stroke-rose-400" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="21" cy="5" r="2.2" className="fill-rose-300" />
    </Frame>
  );
}

/** Lemons and signals: a car with a hidden lemon */
function LemonsAndSignalsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 4 20 L 6 14 Q 7 12 9 12 L 20 12 Q 22 12 24 15 L 28 17 L 28 21 L 4 21 Z" className="fill-orange-500/15 stroke-orange-500" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="9.5" cy="22" r="2.4" className="fill-orange-300" />
      <circle cx="22.5" cy="22" r="2.4" className="fill-orange-300" />
      <ellipse cx="16" cy="7" rx="4.5" ry="3.2" className="fill-yellow-300" />
      <path d="M 20 5 L 22.5 3.5" className="stroke-lime-400" strokeWidth="1.4" strokeLinecap="round" />
    </Frame>
  );
}

/** Cycles and chaos: an orbit spiralling around a cycle */
function CyclesAndChaosIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <ellipse cx="16" cy="16" rx="11" ry="7" transform="rotate(-25 16 16)" className="stroke-fuchsia-500" strokeWidth="1.6" />
      <ellipse cx="16" cy="16" rx="6.5" ry="3.8" transform="rotate(-25 16 16)" className="stroke-fuchsia-300" strokeWidth="1.2" opacity="0.8" />
      <circle cx="25.5" cy="11" r="2.2" className="fill-fuchsia-200" />
    </Frame>
  );
}

export const ECONOMICS_ICONS: Record<EconomicsModuleId, (props: IconProps) => React.JSX.Element> = {
  'supply-and-demand': SupplyAndDemandIcon,
  'consumer-choice': ConsumerChoiceIcon,
  'firms-and-markets': FirmsAndMarketsIcon,
  'emergent-economies': EmergentEconomiesIcon,
  'social-choice': SocialChoiceIcon,
  'economic-geography': EconomicGeographyIcon,
  'bubbles-and-panics': BubblesAndPanicsIcon,
  'lemons-and-signals': LemonsAndSignalsIcon,
  'cycles-and-chaos': CyclesAndChaosIcon,
};
