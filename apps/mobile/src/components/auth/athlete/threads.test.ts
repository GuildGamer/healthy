import { decodeBody } from './body-mesh';
import { createThreadHistory, THREAD_SLOTS, THREAD_STEP_SECONDS } from './threads';

const anchors = decodeBody().threads;

function brightest(samples: Float32Array): number {
  let most = 0;
  for (let at = 3; at < samples.length; at += 4) {
    most = Math.max(most, samples[at] ?? 0);
  }
  return most;
}

describe('createThreadHistory', () => {
  it('starts with no thread at all, then records each step once', () => {
    const written: number[] = [];
    const history = createThreadHistory(anchors, (slot, samples) => {
      written.push(slot);
      expect(brightest(samples)).toBe(0);
    });

    history.advanceTo(0);
    expect(new Set(written).size).toBe(THREAD_SLOTS);

    written.length = 0;
    history.advanceTo(THREAD_STEP_SECONDS * 3.5);
    expect(written).toEqual([1, 2, 3]);
  });

  it('lights up for the jump and stays dark in the push-up', () => {
    let light = 0;
    const history = createThreadHistory(anchors, (_slot, samples) => {
      light = brightest(samples);
    });

    history.advanceTo(6.7);
    history.advanceTo(6.8);
    expect(light).toBeGreaterThan(0.5);

    history.advanceTo(13.3);
    history.advanceTo(13.35);
    expect(light).toBe(0);
  });
});
