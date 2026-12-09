import { describe, expect, it } from 'vitest';
import { accentForHref } from '@/components/shared/ModuleLink';
import { getModule } from '@/lib/modules';

describe('accentForHref', () => {
  it('uses the accent of the module a path points to', () => {
    expect(accentForHref('/logic')).toBe(getModule('logic').accentColor);
    expect(accentForHref('/diophantine-approximation/ineffectivity')).toBe(getModule('diophantine-approximation').accentColor);
    expect(accentForHref('/p-adic-numbers#ostrowski')).toBe(getModule('p-adic-numbers').accentColor);
  });

  it('leaves other paths uncoloured', () => {
    expect(accentForHref('/')).toBeUndefined();
    expect(accentForHref('/atlas')).toBeUndefined();
  });
});
