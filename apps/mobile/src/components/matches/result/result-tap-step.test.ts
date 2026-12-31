import { resultTapStep } from './result-tap-step';

describe('resultTapStep', () => {
  it('goes back on the left third and on from the rest', () => {
    expect(resultTapStep(40, 390, false)).toBe('back');
    expect(resultTapStep(200, 390, false)).toBe('next');
  });

  it('on the board, only the edges step', () => {
    expect(resultTapStep(20, 390, true)).toBe('back');
    expect(resultTapStep(370, 390, true)).toBe('next');
    expect(resultTapStep(200, 390, true)).toBeNull();
  });
});
