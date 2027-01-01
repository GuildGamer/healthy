import { dayDoneContentFits } from './day-done-layout';

describe('dayDoneContentFits', () => {
  it('keeps a finished day with rank and a two-line tip inside the card', () => {
    expect(dayDoneContentFits({ isWeekMet: false, tomorrowLines: 2 })).toBe(true);
  });

  it('keeps a finished week with full-height tiles and rank inside the card', () => {
    expect(dayDoneContentFits({ isWeekMet: true })).toBe(true);
  });
});
