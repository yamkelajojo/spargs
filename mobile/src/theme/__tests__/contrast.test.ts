import { checkContrast } from '../colors';

describe('checkContrast', () => {
  it('returns true for high-contrast pairs', () => {
    expect(checkContrast('#000000', '#FFFFFF')).toBe(true);
    expect(checkContrast('#FFFFFF', '#000000')).toBe(true);
  });

  it('returns false for low-contrast normal text', () => {
    expect(checkContrast('#CCCCCC', '#FFFFFF')).toBe(false);
  });

  it('returns false for low-contrast large text', () => {
    // #CCCCCC on white is ~1.63:1 — fails even large text AA (3:1)
    expect(checkContrast('#CCCCCC', '#FFFFFF', true)).toBe(false);
  });

  it('returns true for WCAG AA threshold (4.5:1)', () => {
    // #767676 on white is exactly 4.54:1 — passes AA normal
    expect(checkContrast('#767676', '#FFFFFF')).toBe(true);
  });

  it('returns false below WCAG AA threshold', () => {
    // #999999 on white is ~2.85:1 — fails AA normal
    expect(checkContrast('#999999', '#FFFFFF')).toBe(false);
  });

  it('handles 3-character hex', () => {
    expect(checkContrast('#000', '#FFF')).toBe(true);
    expect(checkContrast('#CCC', '#FFF')).toBe(false);
  });

  it('handles hex without # prefix', () => {
    expect(checkContrast('000000', 'FFFFFF')).toBe(true);
  });

  it('returns true for non-hex inputs (rgba, named)', () => {
    expect(checkContrast('rgba(0,0,0,1)', '#FFFFFF')).toBe(true);
    expect(checkContrast('red', '#FFFFFF')).toBe(true);
  });

  it('Canna Collective brand forest on white passes normal text AA', () => {
    // #254B3B on white ~9.8:1 — passes AA normal and large
    expect(checkContrast('#254B3B', '#FFFFFF')).toBe(true);
    expect(checkContrast('#254B3B', '#FFFFFF', true)).toBe(true);
  });

  it('Canna Collective dark forest on white passes normal text AA', () => {
    // #1B3A2D on white ~11.1:1 — passes AA normal
    expect(checkContrast('#1B3A2D', '#FFFFFF')).toBe(true);
  });
});
