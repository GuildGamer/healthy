import { describe, expect, it } from 'vitest';
import {
  matchSettledMail,
  matchSettledMailCopy,
} from './match-settled-mail-content.js';

describe('matchSettledMailCopy', () => {
  it('asks the winner to share the card', () => {
    const copy = matchSettledMailCopy({
      contestTitle: 'Push-up Sunday',
      isWinner: true,
      winnerDisplayName: 'Ada',
    });
    expect(copy.subject).toBe('You won Push-up Sunday');
    expect(copy.ctaLabel).toBe('Share your win');
    expect(copy.bodyLines.join(' ')).toMatch(/card/i);
    expect(copy.bodyLines.join(' ')).not.toContain('—');
  });

  it('pulls non-winners to the board and a share card', () => {
    const copy = matchSettledMailCopy({
      contestTitle: 'Push-up Sunday',
      isWinner: false,
      winnerDisplayName: 'Ada',
    });
    expect(copy.headline).toBe('Ada took the top spot');
    expect(copy.ctaLabel).toBe('See the final board');
    expect(copy.bodyLines.join(' ')).toMatch(/share/i);
  });

  it('leads with an honor title when present', () => {
    const copy = matchSettledMailCopy({
      contestTitle: 'Push-up Sunday',
      isWinner: false,
      winnerDisplayName: 'Ada',
      honorTitle: 'Comeback King!',
    });
    expect(copy.headline).toBe('Comeback King!');
    expect(copy.ctaLabel).toBe('Share your honor');
  });
});

describe('matchSettledMail', () => {
  it('embeds the result CTA url', () => {
    const mail = matchSettledMail({
      contestTitle: 'Push-up Sunday',
      isWinner: false,
      winnerDisplayName: 'Ada',
      resultUrl: 'https://beatset.tech/matches/m1/result',
    });
    expect(mail.html).toContain('https://beatset.tech/matches/m1/result');
    expect(mail.text).toContain('https://beatset.tech/matches/m1/result');
  });
});
