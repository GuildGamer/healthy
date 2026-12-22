import { darkDeckCards } from '@product/brand';
import { stickerFill } from './sticker-tone';

describe('stickerFill', () => {
  it('uses night activity tones and streak amber', () => {
    expect(stickerFill('amber')).toBe(darkDeckCards.streakTone);
    expect(stickerFill('strength')).toBe(darkDeckCards.tones.strength);
    expect(stickerFill('walk')).toBe(darkDeckCards.tones.walk);
  });

  it('keeps a contest honor amber whatever activity the contest was', () => {
    expect(stickerFill('contest')).toBe(darkDeckCards.streakTone);
    expect(stickerFill('contest', 'squats')).toBe(darkDeckCards.streakTone);
    expect(stickerFill('contest', 'walk')).toBe(darkDeckCards.streakTone);
  });
});
