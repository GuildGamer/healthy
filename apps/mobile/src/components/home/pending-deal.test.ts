import { createPendingDeal } from './pending-deal';

describe('createPendingDeal', () => {
  it('moves the deck on once, whichever of the animation or a new touch finishes it first', () => {
    const deal = createPendingDeal();

    expect(deal.begin(1)).toBe(true);
    expect(deal.finish()).toBe(1);
    expect(deal.finish()).toBeNull();
  });

  it('refuses a second deal while a card is still leaving, so a double tap cannot repeat a card', () => {
    const deal = createPendingDeal();

    deal.begin(1);

    expect(deal.begin(1)).toBe(false);
    expect(deal.isActive()).toBe(true);
  });

  it('takes a new deal once the last one has finished', () => {
    const deal = createPendingDeal();

    deal.begin(1);
    deal.finish();

    expect(deal.isActive()).toBe(false);
    expect(deal.begin(2)).toBe(true);
  });
});
