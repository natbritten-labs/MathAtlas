import React from 'react';
import { parseMathText, type MathScript } from '@/lib/math-text';

/**
 * Renders a plain-text formula such as "η_A : A → G(F(A))" with real
 * subscripts and superscripts. Use it for labels held as strings; in prose,
 * write <sub> and <sup> directly.
 */
export function MathText({ children }: { children: string | null | undefined | false }) {
  if (!children) return null;
  const segments = parseMathText(children);
  if (segments.every((segment) => segment.script === null)) return <>{children}</>;
  // One element, so a flex or grid parent cannot pull a script away from its base.
  return (
    <span>
      {segments.map((segment, i) => {
        // A script can hold its own scripts, as in 2^(K^Ω(1)).
        if (segment.script === 'sub') return <sub key={i}><MathText>{segment.text}</MathText></sub>;
        if (segment.script === 'sup') return <sup key={i}><MathText>{segment.text}</MathText></sup>;
        return <React.Fragment key={i}>{segment.text}</React.Fragment>;
      })}
    </span>
  );
}

const SCRIPT_SCALE = 0.75;

/** How far each kind of text sits below the baseline, in ems of the label's font. */
const SHIFT: Record<MathScript | 'none', number> = { none: 0, sub: 0.3, sup: -0.45 };

/**
 * The same, for use inside an SVG <text> element. Scripts are placed with dy
 * rather than baseline-shift, which Firefox does not apply to SVG text.
 */
export function SvgMathText({ children }: { children: string | null | undefined | false }) {
  if (!children) return null;
  let shift = 0;
  return (
    <>
      {parseMathText(children).map((segment, i) => {
        const target = SHIFT[segment.script ?? 'none'];
        const scale = segment.script ? SCRIPT_SCALE : 1;
        // dy is measured in the tspan's own font size, so divide by its scale.
        const dy = (target - shift) / scale;
        shift = target;
        return (
          <tspan
            key={i}
            dy={dy === 0 ? undefined : `${Number(dy.toFixed(3))}em`}
            fontSize={segment.script ? `${SCRIPT_SCALE}em` : undefined}
          >
            {segment.text}
          </tspan>
        );
      })}
    </>
  );
}

/**
 * Applies MathText to the plain strings in a node and leaves everything else
 * alone. The shared demo components use it so that a label such as
 * "D = f_xx f_yy" needs no markup where it is written.
 */
export function withMath(node: React.ReactNode): React.ReactNode {
  if (typeof node === 'string') return <MathText>{node}</MathText>;
  if (Array.isArray(node)) {
    return node.map((child, i) =>
      typeof child === 'string' ? <MathText key={i}>{child}</MathText> : child,
    );
  }
  return node;
}
