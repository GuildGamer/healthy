import { rimForLevel, stickerInsetTransform } from './sticker-rim';

describe('rimForLevel', () => {
  it('maps ladder levels to foil rims and leaves non-ladders bare', () => {
    expect(rimForLevel(0)).toBeNull();
    expect(rimForLevel(1)).toBe('bronze');
    expect(rimForLevel(2)).toBe('silver');
    expect(rimForLevel(3)).toBe('gold');
  });
});

describe('stickerInsetTransform', () => {
  it('scales about the shape centre', () => {
    expect(stickerInsetTransform(0.965)).toBe('translate(50 52) scale(0.965) translate(-50 -52)');
  });
});
