import type { SharePoster } from '../types/share-poster';
import { activityCardContent } from './card-content';
import { FRONT_PAGE_LINES } from './card-copy';
import { canLetter, fitLettering, letteringWidth } from './lettering-layout';

const finish = (extras: Partial<SharePoster>): SharePoster => ({
  kind: 'strength',
  label: 'Do 20 push-ups',
  value: '22',
  unit: 'push-ups',
  when: '2026-12-31T09:00:00.000Z',
  ...extras,
});

describe('activityCardContent', () => {
  it('says the same thing right after a set and from history', () => {
    const history = finish({ unit: 'push-ups, counted by camera' });
    expect(activityCardContent(history)).toEqual(activityCardContent(finish({})));
    expect(activityCardContent(history)).toMatchObject({ value: '22', what: 'push-ups' });
  });

  it('shows a hold as time', () => {
    expect(activityCardContent(finish({ value: '80', unit: 'seconds' }))).toMatchObject({
      moment: 'plank',
      value: '1:20',
      what: 'plank',
    });
    expect(activityCardContent(finish({ value: '45', unit: 'seconds' })).value).toBe('0:45');
  });

  it('keeps big counts short and one of anything singular', () => {
    expect(activityCardContent(finish({ value: '5940' })).value).toBe('5.9k');
    expect(activityCardContent(finish({ value: '1' })).what).toBe('push-up');
    const walk = finish({ kind: 'walk', value: '1', unit: 'minutes walked' });
    expect(activityCardContent(walk)).toMatchObject({
      what: 'minute walked',
      whatShort: 'minute',
    });
  });

  it('drops am and pm so the hour can be big', () => {
    const gym = { kind: 'gym', unit: 'at the gym' } as const;
    expect(activityCardContent(finish({ ...gym, value: '7:40\u202fam' })).value).toBe('7:40');
    expect(activityCardContent(finish({ ...gym, value: '19:05' })).value).toBe('19:05');
  });

  it('remembers what a new best beat', () => {
    expect(activityCardContent(finish({ value: '42' }), 31)).toMatchObject({
      moment: 'newBest',
      oldBest: '31',
      headline: ['push-ups.', '31 is old news.'],
    });
    expect(activityCardContent(finish({}))).toMatchObject({ moment: 'reps', oldBest: null });
  });

  it('never puts a number on a check-in', () => {
    const reading = finish({
      kind: 'bloodPressure',
      label: 'Check your blood pressure',
      value: 'Logged',
      unit: '31 Dec',
    });
    expect(activityCardContent(reading)).toMatchObject({
      isWord: true,
      value: 'Logged',
      what: 'Check your blood pressure',
    });
  });

  it('gives each finish the same headline every time it is opened', () => {
    const first = activityCardContent(finish({})).headline;
    expect(activityCardContent(finish({})).headline).toEqual(first);
    expect(FRONT_PAGE_LINES['push-ups']).toContain(first[1]);
  });

  it('keeps every dare on one line', () => {
    for (const line of Object.values(FRONT_PAGE_LINES).flat()) {
      expect(canLetter(line)).toBe(true);
      expect(fitLettering(line, 38, 308, -0.035)).toBeGreaterThan(30);
    }
  });
});

describe('lettering', () => {
  it('fits by width and never past the size asked for', () => {
    expect(fitLettering('1', 150, 248)).toBe(150);
    const size = fitLettering('240', 236, 312);
    expect(size).toBeLessThan(236);
    expect(letteringWidth('240') * size).toBeCloseTo(312);
  });

  it('knows which names it cannot draw', () => {
    expect(canLetter('at the gym')).toBe(true);
    expect(canLetter('Prière')).toBe(false);
  });
});
