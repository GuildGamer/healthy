import { walkProgressMilestonesCrossed } from './walk-progress-crossings';

describe('walkProgressMilestonesCrossed', () => {
  it('fires halfway once when crossing 0.5', () => {
    expect(walkProgressMilestonesCrossed(0.4, 0.55)).toEqual(['halfway']);
    expect(walkProgressMilestonesCrossed(0.55, 0.6)).toEqual([]);
  });

  it('fires nearEnd when crossing 0.9', () => {
    expect(walkProgressMilestonesCrossed(0.85, 0.92)).toEqual(['nearEnd']);
  });

  it('fires goal when reaching 1', () => {
    expect(walkProgressMilestonesCrossed(0.95, 1)).toEqual(['goal']);
  });

  it('bundles every threshold crossed in one step', () => {
    expect(walkProgressMilestonesCrossed(0, 1)).toEqual(['halfway', 'nearEnd', 'goal']);
  });

  it('ignores null or backward progress', () => {
    expect(walkProgressMilestonesCrossed(null, null)).toEqual([]);
    expect(walkProgressMilestonesCrossed(0.8, 0.7)).toEqual([]);
  });
});