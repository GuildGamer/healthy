import { fittedStatFontSize } from './badge-share-fit';

describe('fittedStatFontSize', () => {
  it('keeps short stats at the design size', () => {
    expect(fittedStatFontSize('75', 96, 19)).toBe(19);
    expect(fittedStatFontSize('19 Dec', 96, 19)).toBe(19);
  });

  it('shrinks a 12-letter owner name to the three-stat column', () => {
    const fitted = fittedStatFontSize('Maximilianus', 96, 19);
    expect(fitted).toBeLessThan(19);
    expect('Maximilianus'.length * fitted * 0.62).toBeLessThanOrEqual(96);
  });
});
