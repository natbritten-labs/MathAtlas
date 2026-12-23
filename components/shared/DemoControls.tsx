'use client';

import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Toggle } from '@/components/ui/toggle';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import type { EmbedId } from '@/lib/share/embeds';
import { DemoFields, useDemoField } from './DemoShare';
import { choice, numeric } from '@/lib/share/demo';
import { withMath } from './MathText';

/*
 * Building blocks for interactive demos. Colours come from the nearest
 * [data-accent] ancestor (set by ModulePageLayout), so a demo picks up its
 * module's accent without passing colours around. Options whose colour means
 * something — matching a curve in the plot, say — can override it with `tone`.
 */

const ON_STATE =
  'data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90';

/** The card a demo lives in: the visual on top, DemoControls underneath. */
export function DemoFrame({ className, children, embedId }: { embedId?: EmbedId; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm',
        className,
      )}
    >
      <DemoFields embedId={embedId}>{children}</DemoFields>
    </div>
  );
}

/** The control panel beneath a demo's visual. */
export function DemoControls({ className, children }: { className?: string; children: ReactNode }) {
  return <div data-demo-controls className={cn('space-y-4 border-t p-4', className)}>{children}</div>;
}

/** Small print under a demo: method notes, measured numbers, caveats. */
export function DemoNote({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={cn('text-xs text-muted-foreground', className)}>{withMath(children)}</p>;
}

export interface DemoOption<T extends string | number> {
  value: T;
  label: ReactNode;
  /** Overrides the accent when this option's colour carries meaning. */
  tone?: AccentColor;
  disabled?: boolean;
}

/** Pick exactly one of several options. Clicking the active option keeps it selected. */
export function OptionGroup<T extends string | number>({
  options,
  value,
  onValueChange,
  className,
  itemClassName,
  'aria-label': ariaLabel,
}: {
  options: readonly DemoOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
  itemClassName?: string;
  'aria-label'?: string;
}) {
  const values = options.map(o => o.value);
  const field = choice(JSON.stringify(['option', ariaLabel, values]), value, values, onValueChange);
  useDemoField({ ...field, accepts: n => field.accepts(n) && (!options[n].disabled || n === field.value) });
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={String(value)}
      onValueChange={(next) => {
        if (!next) return;
        const option = options.find((o) => String(o.value) === next);
        if (option) onValueChange(option.value);
      }}
      className={cn('flex-wrap', className)}
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={String(option.value)}
          value={String(option.value)}
          disabled={option.disabled}
          data-accent={option.tone}
          className={cn(ON_STATE, itemClassName)}
        >
          {withMath(option.label)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** An on/off switch rendered as a button, e.g. "Show the bell curve". */
export function ToggleButton({
  pressed,
  onPressedChange,
  tone,
  size = 'sm',
  className,
  disabled,
  title,
  children,
  'aria-label': ariaLabel,
}: {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  tone?: AccentColor;
  size?: 'sm' | 'default';
  className?: string;
  disabled?: boolean;
  title?: string;
  children: ReactNode;
  'aria-label'?: string;
}) {
  const field = choice('toggle:' + (ariaLabel ?? title ?? ''), pressed, [false, true], onPressedChange);
  useDemoField({ ...field, accepts: n => field.accepts(n) && (!disabled || n === field.value) });
  return (
    <Toggle
      title={title}
      variant="outline"
      size={size}
      pressed={pressed}
      onPressedChange={onPressedChange}
      disabled={disabled}
      data-accent={tone}
      aria-label={ariaLabel}
      className={cn(ON_STATE, className)}
    >
      {children}
    </Toggle>
  );
}

/** A one-shot action: resample, step, reset. `primary` marks the main action. */
export function ActionButton({
  onClick,
  primary = false,
  tone,
  size = 'sm',
  disabled,
  title,
  className,
  children,
  'aria-label': ariaLabel,
}: {
  onClick: () => void;
  primary?: boolean;
  tone?: AccentColor;
  size?: 'sm' | 'default';
  disabled?: boolean;
  title?: string;
  className?: string;
  children: ReactNode;
  'aria-label'?: string;
}) {
  return (
    <Button
      title={title}
      type="button"
      variant={primary ? 'default' : 'secondary'}
      size={size}
      onClick={onClick}
      disabled={disabled}
      data-accent={tone}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </Button>
  );
}

/** A native range input styled to the theme, with the filled part of the track in the accent. */
export function RangeInput({
  value,
  min,
  max,
  className,
  style,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'value' | 'min' | 'max'> & {
  value: number;
  min: number;
  max: number;
}) {
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <input
      type="range"
      value={value}
      min={min}
      max={max}
      className={cn('range', className)}
      style={{ '--range-fill': `${fill}%`, ...style } as CSSProperties}
      {...props}
    />
  );
}

/** A range input with a label row above it and the current value on the right. */
export function LabeledSlider({
  label,
  value,
  displayValue,
  min,
  max,
  step = 1,
  onValueChange,
  disabled,
  tone,
  className,
  'aria-label': ariaLabel,
}: {
  label: ReactNode;
  value: number;
  /** What to show on the right; defaults to `value`. */
  displayValue?: ReactNode;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
  disabled?: boolean;
  /** Overrides the accent when the slider drives something with its own colour. */
  tone?: AccentColor;
  className?: string;
  /** Needed when `label` is not plain text. */
  'aria-label'?: string;
}) {
  const key = 'slider:' + (ariaLabel ?? (typeof label === 'string' ? label : ''));
  const field = numeric(key, value, min, max, onValueChange);
  useDemoField({
    ...field,
    accepts: n => {
      if (n === value) return Number.isFinite(n);
      const ticks = (n - min) / step;
      return !disabled && field.accepts(n) && Math.abs(ticks - Math.round(ticks)) < 1e-7;
    },
  });
  return (
    <label data-accent={tone} className={cn('block', className)}>
      <span className="mb-1 flex justify-between gap-3 text-xs text-muted-foreground">
        <span>{withMath(label)}</span>
        <span className="font-mono tabular-nums text-foreground">{withMath(displayValue) ?? value}</span>
      </span>
      <RangeInput
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onValueChange(parseFloat(e.target.value))}
        aria-label={ariaLabel ?? (typeof label === 'string' ? label : undefined)}
        className="w-full"
      />
    </label>
  );
}

/** A big number with a caption, for live readouts under a demo. */
export function DemoStat({
  value,
  label,
  tone,
  alarming = false,
  className,
}: {
  value: ReactNode;
  label: ReactNode;
  tone?: AccentColor;
  /** Flags a value that has gone wrong; shown in rose. */
  alarming?: boolean;
  className?: string;
}) {
  return (
    <div className={className} data-accent={alarming ? 'rose' : tone}>
      <div className="truncate font-mono text-lg font-bold tabular-nums text-module">{withMath(value)}</div>
      <div className="text-[10px] leading-tight text-muted-foreground">{withMath(label)}</div>
    </div>
  );
}

/** A tinted panel for a live explanation that changes with the controls. */
export function DemoCallout({
  tone,
  className,
  children,
}: {
  tone?: AccentColor;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-accent={tone}
      className={cn(
        'rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-foreground',
        className,
      )}
    >
      {withMath(children)}
    </div>
  );
}
