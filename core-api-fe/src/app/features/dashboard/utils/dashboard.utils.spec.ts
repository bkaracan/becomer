import { describe, it, expect } from 'vitest';
import {
  calculateTierProgress,
  formatTimerSeconds,
  formatTurkishTimeWithLocative,
  getTurkishTimeLocativeSuffix,
} from './dashboard.utils';

describe('dashboard.utils', () => {
  it('applies TDK locative suffix rules for Turkish clock times', () => {
    expect(formatTurkishTimeWithLocative('09:00')).toBe("09:00'da");
    expect(formatTurkishTimeWithLocative('14:00')).toBe("14:00'te");
    expect(formatTurkishTimeWithLocative('21:00')).toBe("21:00'de");
    expect(formatTurkishTimeWithLocative('10:40')).toBe("10:40'ta");
    expect(formatTurkishTimeWithLocative('18:30')).toBe("18:30'da");
    expect(getTurkishTimeLocativeSuffix('invalid')).toBe("'da");
  });

  it('formats timer seconds cleanly as MM:SS', () => {
    expect(formatTimerSeconds(0)).toBe('00:00');
    expect(formatTimerSeconds(-5)).toBe('00:00');
    expect(formatTimerSeconds(65)).toBe('01:05');
    expect(formatTimerSeconds(1500)).toBe('25:00');
  });

  it('calculates Bronze -> Silver -> Gold -> Platinum -> Diamond tiers accurately', () => {
    expect(calculateTierProgress(0).tier).toBe('BRONZE');
    expect(calculateTierProgress(5).percentage).toBe(50);

    const silver = calculateTierProgress(10);
    expect(silver.tier).toBe('SILVER');
    expect(silver.badgesInTier).toBe(0);
    expect(silver.requiredForNext).toBe(25);

    const gold = calculateTierProgress(35);
    expect(gold.tier).toBe('GOLD');
    expect(gold.requiredForNext).toBe(50);

    const platinum = calculateTierProgress(85);
    expect(platinum.tier).toBe('PLATINUM');
    expect(platinum.requiredForNext).toBe(100);

    const diamond = calculateTierProgress(185);
    expect(diamond.tier).toBe('DIAMOND');
    expect(diamond.percentage).toBe(100);
    expect(diamond.requiredForNext).toBe(0);
  });
});
