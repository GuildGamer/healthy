import { posterForSuccess } from './success-poster';
import { posterHeroNumber } from './success-poster-hero';

describe('posterHeroNumber', () => {
  it('reads counted reps and minutes', () => {
    const reps = posterForSuccess({ title: 'Push-ups', face: 'reps', count: 42, metric: 'pushups' });
    expect(posterHeroNumber(reps)).toBe(42);

    const minutes = posterForSuccess({ title: 'Walk', face: 'minutes', minutes: 15 });
    expect(posterHeroNumber(minutes)).toBe(15);
  });

  it('stays null for non-numeric heroes', () => {
    const done = posterForSuccess({ title: 'Mobility', face: 'done' });
    expect(posterHeroNumber(done)).toBeNull();
  });
});