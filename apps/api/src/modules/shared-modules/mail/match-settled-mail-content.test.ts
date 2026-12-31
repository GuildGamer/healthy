import { describe, expect, it } from 'vitest';
import { matchSettledMail, matchSettledMailCopy } from './match-settled-mail-content.js';

const result = { contestTitle: 'Push-up Sunday', isWinner: false, winnerDisplayName: 'Ada' };

describe('matchSettledMailCopy', () => {
  it('asks the winner to share the card', () => {
    expect(matchSettledMailCopy({ ...result, isWinner: true })).toMatchObject({
      subject: 'You won Push-up Sunday',
      block: { text: '1st' },
      headline: 'You took it.',
      ctaLabel: 'Share your win',
    });
  });

  it('leads with an accolade, without the shout', () => {
    expect(matchSettledMailCopy({ ...result, honorTitle: 'Comeback King!' })).toMatchObject({
      subject: 'Comeback King in Push-up Sunday',
      block: { text: 'Comeback King' },
      headline: 'That’s you.',
      ctaLabel: 'Share your card',
    });
  });

  it('tells everyone else who won', () => {
    expect(matchSettledMailCopy(result)).toMatchObject({
      subject: 'Ada won Push-up Sunday',
      block: { text: 'Ada' },
      ctaLabel: 'See the final board',
    });
  });

  it('says so when nobody did', () => {
    expect(matchSettledMailCopy({ ...result, winnerDisplayName: null }).headline).toBe(
      'No winner this time.',
    );
  });
});

describe('matchSettledMail', () => {
  it('opens the result', () => {
    const resultUrl = 'https://beatset.tech/matches/m1/result';
    const mail = matchSettledMail({ ...result, resultUrl, apiUrl: 'https://api.example.com' });
    expect(mail.html).toContain(resultUrl);
    expect(mail.text).toContain(resultUrl);
  });
});
