import { mixHex, withAlpha } from './with-alpha';

describe('withAlpha', () => {
  it('appends the opacity as a two-digit hex byte', () => {
    expect(withAlpha('#3DDC97', 0.16)).toBe('#3DDC9729');
    expect(withAlpha('#0B1220', 1)).toBe('#0B1220FF');
    expect(withAlpha('#0B1220', 0)).toBe('#0B122000');
  });

  it('clamps opacity outside 0 to 1', () => {
    expect(withAlpha('#0B1220', 2)).toBe('#0B1220FF');
    expect(withAlpha('#0B1220', -1)).toBe('#0B122000');
  });
});

describe('mixHex', () => {
  it("mixes two hexes by the first one's share", () => {
    expect(mixHex('#FFFFFF', '#000000', 0.5)).toBe('#808080');
    expect(mixHex('#998CEA', '#121A2B', 1)).toBe('#998CEA');
    expect(mixHex('#998CEA', '#121A2B', 0)).toBe('#121A2B');
  });

  it('clamps the share to 0 to 1', () => {
    expect(mixHex('#FFFFFF', '#000000', 3)).toBe('#FFFFFF');
  });
});
