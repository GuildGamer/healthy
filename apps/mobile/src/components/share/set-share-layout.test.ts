import {
  fitPortraitMedia,
  fitShareCard,
  SHARE_CARD_ASPECT,
  sharePagerLayout,
  sharePages,
  swatchFadeRange,
} from './set-share-layout';

describe('set-share-layout', () => {
  it('leads with your own footage, and with the ticket among the cards', () => {
    expect(sharePages({ hasClip: false, hasPhoto: false })).toEqual([
      'ticket',
      'stickers',
      'frontPage',
    ]);
    expect(sharePages({ hasClip: true, hasPhoto: true })[0]).toBe('video');
    expect(sharePages({ hasClip: false, hasPhoto: true }).slice(0, 2)).toEqual(['photo', 'ticket']);
  });

  it('leaves room for the next card to show at the side', () => {
    const { card, stageHeight } = sharePagerLayout({
      windowWidth: 390,
      roomHeight: 600,
      hasClip: false,
    });
    expect(card.width).toBeCloseTo(276);
    expect(card.height).toBeCloseTo(345);
    expect(stageHeight).toBe(card.height);
  });

  it('shrinks the card on a short screen so names and colours still fit', () => {
    const { card } = sharePagerLayout({ windowWidth: 375, roomHeight: 360, hasClip: false });
    expect(card.height).toBe(360 - 121);
    expect(card.width / card.height).toBeCloseTo(SHARE_CARD_ASPECT);
  });

  it('gives a clip its own tall shape', () => {
    const { video, stageHeight } = sharePagerLayout({
      windowWidth: 390,
      roomHeight: 560,
      hasClip: true,
    });
    expect(video.width / video.height).toBeCloseTo(9 / 16);
    expect(stageHeight).toBe(video.height);
  });

  it('has a card before the room is measured', () => {
    const { card } = sharePagerLayout({ windowWidth: 390, roomHeight: 0, hasClip: false });
    expect(card.width).toBeCloseTo(276);
  });

  it('fits a box by width or by height, whichever binds', () => {
    expect(fitPortraitMedia(400, 200, 3 / 4)).toEqual({ width: 150, height: 200 });
    expect(fitPortraitMedia(300, 800, 3 / 4)).toEqual({ width: 300, height: 400 });
    expect(fitPortraitMedia(0, 400, 0.8)).toEqual({ width: 0, height: 0 });
    expect(fitShareCard(342, 900)).toEqual({ width: 342, height: 342 / SHARE_CARD_ASPECT });
  });

  it('fades the colour row in over the second half of the swipe to the card', () => {
    expect(swatchFadeRange(1, 400)).toEqual([200, 400]);
  });
});
