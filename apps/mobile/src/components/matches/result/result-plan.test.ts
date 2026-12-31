import { liveBoard, standing } from '../testing/match-fixtures';
import { resultSteps } from './result-plan';

function board(scores: readonly number[], youIndex = 0) {
  return liveBoard({
    standings: scores.map((score, index) =>
      standing({ userId: `u${index}`, isYou: index === youIndex, rank: index + 1, score }),
    ),
  });
}

describe('resultSteps', () => {
  it('goes from the podium to you to everyone', () => {
    expect(resultSteps(board([9, 8, 7, 6], 1), false)).toEqual(['podium', 'place', 'board']);
  });

  it('hands a badge over in place of your own block', () => {
    expect(resultSteps(board([9, 8, 7, 6]), true)).toEqual(['podium', 'badge', 'board']);
  });

  it('ends on you when the podium already showed both of you', () => {
    expect(resultSteps(board([9, 8], 1), false)).toEqual(['podium', 'place']);
  });

  it('skips your step when you did not score', () => {
    expect(resultSteps(board([9, 8, 0], 2), false)).toEqual(['podium', 'board']);
  });

  it('is one quiet page when nobody scored', () => {
    expect(resultSteps(board([0, 0, 0]), false)).toEqual(['nobody']);
  });
});
