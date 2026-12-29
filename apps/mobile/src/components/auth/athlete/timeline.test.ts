import { LOOP_SECONDS, motionSecondsAt, SET_SECONDS } from './choreography';
import { ARRIVE_SECONDS, createAthleteTimeline, LEAVE_SECONDS } from './timeline';

const ARRIVED_MS = ARRIVE_SECONDS * 1000;
const LEAVE_MS = LEAVE_SECONDS * 1000;

describe('createAthleteTimeline', () => {
  it('shows nothing until he is wanted', () => {
    expect(createAthleteTimeline().momentAt(0, false)).toBeNull();
  });

  it('forms out of dust, then trains solid for whole sets', () => {
    const timeline = createAthleteTimeline();

    expect(timeline.momentAt(0, true)).toMatchObject({ dust: 1, opacity: 0, motionSeconds: 0 });
    for (let second = 0; second < LOOP_SECONDS * 2; second += 0.25) {
      expect(timeline.momentAt(ARRIVED_MS + second * 1000, true)).toMatchObject({
        dust: 0,
        opacity: 1,
      });
    }
  });

  it('leaves as dust from the pose he was in, without a jump', () => {
    const timeline = createAthleteTimeline();
    timeline.momentAt(0, true);
    const caught = timeline.momentAt(ARRIVED_MS + 6000, true);
    const first = timeline.momentAt(ARRIVED_MS + 6000, false);

    expect(first).toEqual(caught);
    const nearlyGone = timeline.momentAt(ARRIVED_MS + 6000 + LEAVE_MS - 1, false);
    expect(nearlyGone?.dust).toBeCloseTo(1, 3);
    expect(nearlyGone?.opacity).toBeCloseTo(0, 3);
    expect(timeline.momentAt(ARRIVED_MS + 6000 + LEAVE_MS, false)).toBeNull();
  });

  it('leaves without a jump even while still arriving', () => {
    const timeline = createAthleteTimeline();
    timeline.momentAt(0, true);
    const caught = timeline.momentAt(600, true);

    expect(timeline.momentAt(600, false)).toEqual(caught);
  });

  it('arrives again when called back, even if he had not finished leaving', () => {
    const timeline = createAthleteTimeline();
    timeline.momentAt(0, true);
    timeline.momentAt(ARRIVED_MS, true);
    timeline.momentAt(ARRIVED_MS, false);
    timeline.momentAt(ARRIVED_MS + 200, true);

    expect(timeline.momentAt(ARRIVED_MS + LEAVE_MS, true)).toMatchObject({ dust: 1, opacity: 0 });
  });
});

describe('motionSecondsAt', () => {
  it('never runs backwards and joins one set to the next', () => {
    let previous = motionSecondsAt(0);
    for (let seconds = 0.01; seconds < LOOP_SECONDS * 2; seconds += 0.01) {
      const at = motionSecondsAt(seconds);
      expect(at).toBeGreaterThan(previous);
      expect(at - previous).toBeLessThan(0.02);
      previous = at;
    }
    expect(motionSecondsAt(LOOP_SECONDS)).toBeCloseTo(SET_SECONDS);
  });
});
