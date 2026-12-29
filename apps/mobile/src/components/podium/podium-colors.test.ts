import { darkDeckCards, lightDeckCards } from '@product/brand';
import { inkOn, tonePodium } from './podium-colors';

describe('podium colours', () => {
  it('picks the ink that reads on the block', () => {
    expect(inkOn('#F5BC42')).toBe('#0B1220');
    expect(inkOn('#6B4FD8')).toBe('#FFFFFF');
  });

  it('gives each place its own step of the group colour', () => {
    for (const [cards, isPale] of [
      [darkDeckCards, false],
      [lightDeckCards, true],
    ] as const) {
      const places = tonePodium({ tone: cards.tones.strength, fill: cards.strength, isPale });
      expect(places[0]!.front).toBe(cards.tones.strength);
      expect(new Set(places.map((place) => place.front)).size).toBe(3);
    }
  });
});
