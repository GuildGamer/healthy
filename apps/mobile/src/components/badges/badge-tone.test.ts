import { darkDeckCards } from '@product/brand';
import { badgeFill } from './badge-tone';

describe('badgeFill', () => {
  it('uses night activity tones and streak amber', () => {
    expect(badgeFill('amber')).toBe(darkDeckCards.streakTone);
    expect(badgeFill('strength')).toBe(darkDeckCards.tones.strength);
    expect(badgeFill('walk')).toBe(darkDeckCards.tones.walk);
  });

  it('keeps a contest honor amber whatever activity the contest was', () => {
    expect(badgeFill('contest')).toBe(darkDeckCards.streakTone);
    expect(badgeFill('contest', 'squats')).toBe(darkDeckCards.streakTone);
    expect(badgeFill('contest', 'walk')).toBe(darkDeckCards.streakTone);
  });
});
