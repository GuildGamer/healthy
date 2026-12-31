import { quickPoseFeaturesFor } from './quickpose-exercise';

describe('quickPoseFeaturesFor', () => {
  it('keeps the push-up fitness feature and inside bar', () => {
    expect(quickPoseFeaturesFor('pushups')).toEqual([
      'fitness.pushUps',
      'overlay.wholeBody',
      'inside.wholeBody',
    ]);
  });

  it('drops side-on fitness features for plank and sit-ups', () => {
    expect(quickPoseFeaturesFor('plank')).toEqual(['overlay.wholeBody', 'inside.wholeBody']);
    expect(quickPoseFeaturesFor('sit_ups')).toEqual(['overlay.wholeBody', 'inside.wholeBody']);
  });
});
