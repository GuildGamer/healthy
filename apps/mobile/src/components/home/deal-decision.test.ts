import { dealDecision, isPastCommit, resistedDrag } from './deal-decision';

const CARD_WIDTH = 350;

describe('dealDecision', () => {
  it('deals forward once a slow drag passes just over a third of the card', () => {
    expect(dealDecision(-130, 0, CARD_WIDTH)).toBe('forward');
    expect(dealDecision(-110, 0, CARD_WIDTH)).toBe('settle');
  });

  it('deals back on a slow drag to the right', () => {
    expect(dealDecision(130, 0, CARD_WIDTH)).toBe('back');
    expect(dealDecision(110, 0, CARD_WIDTH)).toBe('settle');
  });

  it('deals on a short flick that would carry the card past the line', () => {
    expect(dealDecision(-40, -600, CARD_WIDTH)).toBe('forward');
    expect(dealDecision(40, 600, CARD_WIDTH)).toBe('back');
  });

  it('treats a flick shorter than a slip as no deal', () => {
    expect(dealDecision(-20, -2000, CARD_WIDTH)).toBe('settle');
  });

  it('follows the drag when it ends with a flick the other way', () => {
    expect(dealDecision(130, -20, CARD_WIDTH)).toBe('back');
    expect(dealDecision(-130, 20, CARD_WIDTH)).toBe('forward');
  });

  it('springs back a rightward drag that a leftward flick cannot carry over the line', () => {
    expect(dealDecision(100, -200, CARD_WIDTH)).toBe('settle');
  });
});

describe('isPastCommit', () => {
  it('ticks once letting go would deal', () => {
    expect(isPastCommit(-130, CARD_WIDTH)).toBe(true);
    expect(isPastCommit(130, CARD_WIDTH)).toBe(true);
    expect(isPastCommit(-60, CARD_WIDTH)).toBe(false);
  });
});

describe('resistedDrag', () => {
  it('follows the finger while there is a card that way', () => {
    expect(resistedDrag(-80, CARD_WIDTH, true, true)).toBe(-80);
    expect(resistedDrag(80, CARD_WIDTH, true, true)).toBe(80);
  });

  it('holds the card back past the first and the last card', () => {
    const heldForward = resistedDrag(-200, CARD_WIDTH, true, false);
    const heldBack = resistedDrag(200, CARD_WIDTH, false, true);

    expect(heldForward).toBeGreaterThan(-200);
    expect(heldForward).toBeLessThan(0);
    expect(heldBack).toBeLessThan(200);
    expect(heldBack).toBeGreaterThan(0);
  });

  it('gives less the further the finger pulls', () => {
    const near = Math.abs(resistedDrag(-50, CARD_WIDTH, true, false));
    const far = Math.abs(resistedDrag(-300, CARD_WIDTH, true, false));

    expect(far - near).toBeLessThan(250);
  });
});
