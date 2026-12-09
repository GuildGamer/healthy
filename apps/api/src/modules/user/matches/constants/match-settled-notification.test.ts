import { describe, expect, it } from 'vitest';
import {
  matchSettledIdempotencyKey,
  matchSettledPushCopy,
} from './match-settled-notification.js';

describe('matchSettledPushCopy', () => {
  it('congratulates the winner with a share hook', () => {
    expect(
      matchSettledPushCopy({
        contestTitle: 'Push-up Sunday',
        isWinner: true,
        winnerDisplayName: 'Ada',
      }),
    ).toEqual({
      title: 'You won Push-up Sunday',
      body: 'Your card is ready. Drop it in the chat.',
    });
  });

  it('names the winner and pulls non-winners to their place and card', () => {
    expect(
      matchSettledPushCopy({
        contestTitle: 'Push-up Sunday',
        isWinner: false,
        winnerDisplayName: 'Ada',
      }),
    ).toEqual({
      title: 'Ada took the top spot',
      body: 'See your place · grab a card to share.',
    });
  });

  it('stays open-worthy when there is no winner name', () => {
    expect(
      matchSettledPushCopy({
        contestTitle: 'vs Bee',
        isWinner: false,
        winnerDisplayName: null,
      }),
    ).toEqual({
      title: 'vs Bee is settled',
      body: 'Final board and share cards are in.',
    });
  });

  it('leads with the recipient honor title when they earned one', () => {
    expect(
      matchSettledPushCopy({
        contestTitle: 'Push-up Sunday',
        isWinner: false,
        winnerDisplayName: 'Ada',
        honorTitle: 'Comeback King!',
      }),
    ).toEqual({
      title: 'Comeback King!',
      body: 'Your highlight card is ready to share.',
    });
  });

  it('never uses an em dash', () => {
    const copy = matchSettledPushCopy({
      contestTitle: 'vs Bee',
      isWinner: false,
      winnerDisplayName: 'Cam',
    });
    expect(`${copy.title} ${copy.body}`).not.toContain('—');
  });
});

describe('matchSettledIdempotencyKey', () => {
  it('is unique per match and recipient', () => {
    expect(matchSettledIdempotencyKey('m1', 'u1')).toBe('match_settled:m1:u1');
  });
});
