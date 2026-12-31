import { dayDoneBodyHeight, dayDoneContentFits, dayDoneContentHeight } from './day-done-layout';

describe('dayDoneContentFits', () => {
  it('keeps a finished day with rank and a two-line tip inside the card', () => {
    expect(
      dayDoneContentFits({ isWeekMet: false, hasTomorrowTip: true, tomorrowLines: 2 }),
    ).toBe(true);
  });

  it('keeps a finished week with tiles, rank and a two-line tip inside the card', () => {
    expect(dayDoneContentFits({ isWeekMet: true, hasTomorrowTip: true, tomorrowLines: 2 })).toBe(
      true,
    );
    expect(dayDoneContentHeight({ isWeekMet: true, hasTomorrowTip: true })).toBeLessThanOrEqual(
      dayDoneBodyHeight(true),
    );
  });
});
