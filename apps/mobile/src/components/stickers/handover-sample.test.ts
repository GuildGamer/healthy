import { HANDOVER, HANDOVER_TRACK } from './handover-track';
import { handoverScale, sampleHandoverTrack } from './handover-sample';

describe('sampleHandoverTrack', () => {
  it('starts hidden and rests on the card after the last row', () => {
    expect(sampleHandoverTrack(0).size).toBe(0);
    expect(sampleHandoverTrack(HANDOVER_TRACK[HANDOVER_TRACK.length - 1]!.ms + 10)).toEqual({
      x: HANDOVER.rest.x,
      y: HANDOVER.rest.y,
      size: HANDOVER.rest.size,
      rot: HANDOVER.rest.rot,
      lift: 0,
      front: true,
    });
  });

  it('keeps the sticker behind the goat until the throw', () => {
    expect(sampleHandoverTrack(900).front).toBe(false);
    expect(sampleHandoverTrack(970).front).toBe(true);
  });

  it('lerps between neighbouring rows', () => {
    const mid = sampleHandoverTrack((HANDOVER_TRACK[6]!.ms + HANDOVER_TRACK[7]!.ms) / 2);
    expect(mid.size).toBeGreaterThan(HANDOVER_TRACK[6]!.size);
    expect(mid.size).toBeLessThan(HANDOVER_TRACK[7]!.size);
  });
});

describe('handoverScale', () => {
  it('maps the 360-wide reference onto the phone', () => {
    expect(handoverScale(360)).toBe(1);
    expect(handoverScale(390)).toBeCloseTo(390 / 360);
  });
});
