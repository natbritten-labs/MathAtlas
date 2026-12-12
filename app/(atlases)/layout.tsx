import { AtlasHero } from '@/components/home/AtlasHero';
import type { GlobeDot } from '@/components/home/AtlasGlobe';
import { AmbientParticleField } from '@/components/shared/AmbientParticleField';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { atlasOf } from '@/lib/atlases';
import { isModuleEnabled } from '@/lib/feature-flags';
import { MATH_MODULES } from '@/lib/modules';

/** Tailwind's 400 shades, for the globe's canvas */
const ACCENT_HEX: Record<AccentColor, string> = {
  blue: '#60a5fa',
  purple: '#c084fc',
  teal: '#2dd4bf',
  rose: '#fb7185',
  orange: '#fb923c',
  indigo: '#818cf8',
  amber: '#fbbf24',
  cyan: '#22d3ee',
  emerald: '#34d399',
  violet: '#a78bfa',
  fuchsia: '#e879f9',
};

/**
 * The four atlas homepages share this layout, so the hero stays mounted as
 * you move between them. Only the globe's dots cross to the client, not the
 * module registry.
 */
export default function AtlasesLayout({ children }: { children: React.ReactNode }) {
  const dots: GlobeDot[] = MATH_MODULES.filter((module) => isModuleEnabled(module.id)).map((module) => ({
    atlas: atlasOf(module.id),
    color: ACCENT_HEX[module.accentColor],
  }));
  return (
    <div className="min-h-screen bg-background">
      <AtlasHero dots={dots} />
      {/* Sparse dots across the whole page, thinning out away from the title */}
      <AmbientParticleField />
      {children}
    </div>
  );
}
