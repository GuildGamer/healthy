import { darkDeckCards } from '@product/brand';
import { stickerFill } from './sticker-tone';

describe('stickerFill', () => {
  it('uses night activity tones and streak amber', () => {
    expect(stickerFill('amber')).toBe(darkDeckCards.streakTone);
    expect(stickerFill('strength')).toBe(darkDeckCards.tones.strength);
    expect(stickerFill('walk')).toBe(darkDeckCards.tones.walk);
  });

  it('paints a contest honor in the contest activity tone', () => {
    expect(stickerFill('contest', 'squats')).toBe(darkDeckCards.tones.gym);
    expect(stickerFill('contest', 'pushups')).toBe(darkDeckCards.tones.strength);
    expect(stickerFill('contest', 'plank')).toBe(darkDeckCards.tones.mobility);
    expect(stickerFill('contest', 'walk')).toBe(darkDeckCards.tones.walk);
  });

  it('refuses a contest tone with no contest activity', () => {
    expect(() => stickerFill('contest')).toThrow(
      'A contest sticker needs the contest activity to pick its tone',
    );
  });
});
