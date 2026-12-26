import {
  RIM_IDLE_EVERY_MS,
  RIM_LANDING_LEAD_MS,
  RIM_LANDING_MS,
  rimBump,
  rimIdleFlash,
  rimLandingFlash,
  rimLandingSweep,
  rimSweep,
} from './rim-light';

const LANDING_END = RIM_LANDING_MS - RIM_LANDING_LEAD_MS;

describe('the landing', () => {
  it('knocks the badge a little, then lets it rest', () => {
    expect(rimBump(-RIM_LANDING_LEAD_MS)).toBe(1);
    expect(rimBump(70)).toBeCloseTo(1.03);
    expect(rimBump(400)).toBe(1);
  });

  it('flashes at the tip as the metal stops', () => {
    expect(rimLandingFlash(-60).starOpacity).toBe(0);
    expect(rimLandingFlash(90).starOpacity).toBeCloseTo(1);
    expect(rimLandingFlash(90).starScale).toBeCloseTo(1);
  });

  it('sweeps once the flash has had its moment', () => {
    expect(rimLandingSweep(200)).toBeNull();
    expect(rimLandingSweep(700)).not.toBeNull();
  });

  it('leaves nothing behind when the clock stops', () => {
    expect(rimBump(LANDING_END)).toBe(1);
    expect(rimLandingSweep(LANDING_END)).toBeNull();
    expect(rimLandingFlash(LANDING_END)).toMatchObject({ starOpacity: 0, glowOpacity: 0 });
  });
});

describe('the quiet sweep', () => {
  it('waits, then sweeps and ends with a smaller glint', () => {
    expect(rimSweep(-1)).toBeNull();
    expect(rimSweep(400)).not.toBeNull();
    expect(rimIdleFlash(690).starScale).toBeCloseTo(0.6);
  });

  it('is clear before it starts again', () => {
    expect(rimSweep(RIM_IDLE_EVERY_MS)).toBeNull();
    expect(rimIdleFlash(RIM_IDLE_EVERY_MS).glowOpacity).toBe(0);
  });
});
