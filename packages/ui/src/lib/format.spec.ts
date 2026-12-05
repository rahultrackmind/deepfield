import { fmt, fmtDistance, fmtDuration, fmtEnergy } from './format';

describe('format', () => {
  it('uses scientific notation outside 0.001–999,999', () => {
    expect(fmt(1.5e14)).toBe('1.50 × 10¹⁴');
    expect(fmt(2.5e-5)).toBe('2.50 × 10⁻⁵');
    expect(fmt(0)).toBe('0');
    expect(fmt(Infinity)).toBe('∞');
  });
  it('picks readable units', () => {
    expect(fmtDuration(90)).toBe('90 s');
    expect(fmtDuration(3.8e-5)).toBe('38 μs');
    expect(fmtDistance(1.495978707e11)).toBe('1 AU');
    expect(fmtEnergy(1.8e14)).toBe('180 TJ');
  });
});
