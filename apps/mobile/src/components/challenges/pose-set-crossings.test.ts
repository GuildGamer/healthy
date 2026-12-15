import { holdCountdownSecond, poseSetMilestonesCrossed } from './pose-set-crossings';

describe('poseSetMilestonesCrossed', () => {
  it('fires target when count reaches the goal on a rep', () => {
    expect(
      poseSetMilestonesCrossed({
        previousCount: 9,
        nextCount: 10,
        thresholds: { target: 10, beat: null, best: null },
      }),
    ).toEqual(['target']);
  });

  it('does not re-fire when count stays at or above the target', () => {
    expect(
      poseSetMilestonesCrossed({
        previousCount: 10,
        nextCount: 11,
        thresholds: { target: 10, beat: null, best: null },
      }),
    ).toEqual([]);
  });

  it('fires beat for a contest score threshold', () => {
    expect(
      poseSetMilestonesCrossed({
        previousCount: 24,
        nextCount: 25,
        thresholds: { target: null, beat: 25, best: null },
      }),
    ).toEqual(['beat']);
  });

  it('fires best only when strictly beating the prior record', () => {
    expect(
      poseSetMilestonesCrossed({
        previousCount: 19,
        nextCount: 20,
        thresholds: { target: null, beat: null, best: 20 },
      }),
    ).toEqual([]);

    expect(
      poseSetMilestonesCrossed({
        previousCount: 20,
        nextCount: 21,
        thresholds: { target: null, beat: null, best: 20 },
      }),
    ).toEqual(['best']);
  });

  it('can surface multiple kinds on one rep when thresholds align', () => {
    expect(
      poseSetMilestonesCrossed({
        previousCount: 9,
        nextCount: 10,
        thresholds: { target: 10, beat: 10, best: null },
      }),
    ).toEqual(['target', 'beat']);
  });
});

describe('holdCountdownSecond', () => {
  it('announces each whole second in the last five before target', () => {
    expect(
      holdCountdownSecond({
        elapsedSeconds: 55,
        targetSeconds: 60,
        lastAnnouncedSecond: null,
      }),
    ).toBe(5);

    expect(
      holdCountdownSecond({
        elapsedSeconds: 56,
        targetSeconds: 60,
        lastAnnouncedSecond: 5,
      }),
    ).toBe(4);
  });

  it('stays silent outside the final window', () => {
    expect(
      holdCountdownSecond({
        elapsedSeconds: 50,
        targetSeconds: 60,
        lastAnnouncedSecond: null,
      }),
    ).toBeNull();
  });
});