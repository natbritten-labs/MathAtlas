import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { SHARE_IMAGE_SIZE } from './metadata';

/** Tailwind's 400 shades, matching each module's headings and links. */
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

const BACKGROUND = '#0a0a1a';

type CardFont = { name: string; data: Buffer; weight: 400 | 600 };
let fonts: Promise<CardFont[]> | undefined;

/**
 * Geist, the site's typeface, with fallbacks for what it lacks: Noto Sans
 * cut down to the superscripts and subscripts block (ⁿ, ₚ), and Noto Sans
 * Math for Greek letters and operators (∂, ∫, ℤ).
 */
function loadFonts() {
  const files = [
    ['Geist', 'Geist-Regular.ttf', 400],
    ['Geist', 'Geist-SemiBold.ttf', 600],
    ['Noto Sans', 'NotoSans-Scripts.ttf', 400],
    ['Noto Sans Math', 'NotoSansMath-Regular.woff', 400],
  ] as const;
  fonts ??= Promise.all(
    files.map(async ([name, file, weight]) => ({
      name,
      data: await readFile(join(process.cwd(), 'lib/share/fonts', file)),
      weight,
    })),
  );
  return fonts;
}

/** The MathAtlas globe, as in public/icon.svg, drawn in the card's accent. */
function Globe({ size, color, opacity = 1 }: { size: number; color: string; opacity?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ opacity }}>
      <circle cx="32" cy="32" r="28" stroke={color} strokeWidth="2" />
      <ellipse cx="32" cy="32" rx="12" ry="28" stroke={color} strokeWidth="1.5" />
      <ellipse cx="32" cy="32" rx="28" ry="8" stroke={color} strokeWidth="1.5" />
      <ellipse cx="32" cy="20" rx="22" ry="5" stroke={color} strokeWidth="1" opacity="0.6" />
      <ellipse cx="32" cy="44" rx="22" ry="5" stroke={color} strokeWidth="1" opacity="0.6" />
      <ellipse cx="32" cy="32" rx="24" ry="28" stroke={color} strokeWidth="1" opacity="0.4" transform="rotate(30 32 32)" />
      <ellipse cx="32" cy="32" rx="24" ry="28" stroke={color} strokeWidth="1" opacity="0.4" transform="rotate(-30 32 32)" />
    </svg>
  );
}

/**
 * Satori applies Geist's kerning pairs to plain spaces, which leaves some
 * word gaps visibly wider than others. A no-break space has no kerning pairs;
 * the zero-width space after it keeps the line free to wrap there.
 */
function spaced(text: string): string {
  return text.replace(/ /g, '\u00a0\u200b');
}

export interface ShareCard {
  /** The large headline: a lesson, module or the site's tagline. */
  title: string;
  /** A small label above the headline, such as the module a lesson is in. */
  eyebrow?: string;
  description: string;
  accent: AccentColor;
}

export async function renderShareCard({ title, eyebrow, description, accent }: ShareCard) {
  const color = ACCENT_HEX[accent];
  const titleSize = title.length > 36 ? 64 : 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          backgroundColor: BACKGROUND,
          backgroundImage: `radial-gradient(ellipse 70% 80% at 0% 0%, ${color}33, transparent 70%)`,
          fontFamily: 'Geist',
          color: '#f8fafc',
        }}
      >
        <div style={{ position: 'absolute', right: -230, top: 110, display: 'flex' }}>
          <Globe size={560} color={color} opacity={0.22} />
        </div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
            padding: '64px 72px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Globe size={52} color={color} />
            <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: -0.5 }}>MathAtlas</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 860 }}>
            {eyebrow && (
              <div style={{ fontSize: 30, fontWeight: 600, color, marginBottom: 18 }}>{spaced(eyebrow)}</div>
            )}
            <div
              style={{
                fontSize: titleSize,
                fontWeight: 600,
                lineHeight: 1.08,
                letterSpacing: -1.5,
                display: 'block',
                lineClamp: 3,
              }}
            >
              {spaced(title)}
            </div>
            <div
              style={{
                marginTop: 26,
                fontSize: 28,
                lineHeight: 1.4,
                color: '#94a3b8',
                display: 'block',
                lineClamp: 2,
              }}
            >
              {spaced(description)}
            </div>
          </div>

          <div style={{ display: 'flex', fontSize: 24, color: '#64748b' }}>
            {spaced('Interactive demos · Narrated lessons')}
          </div>
        </div>
      </div>
    ),
    { ...SHARE_IMAGE_SIZE, fonts: await loadFonts() },
  );
}
