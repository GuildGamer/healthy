import { frontPageMail } from './layout/front-page-mail.js';
import type { MailParts } from './layout/mail-document.js';

export type MatchSettledMailCopy = {
  subject: string;
  preheader: string;
  block: { text: string; color: string; size: number };
  headline: string;
  body: string;
  ctaLabel: string;
};

type MatchSettledResult = {
  contestTitle: string;
  isWinner: boolean;
  winnerDisplayName: string | null;
  honorTitle?: string | null;
};

/**
 * Settlement mail that gets people into the result screen to share a card.
 * Voice: beat, board, card, chat. No health language, no em dashes.
 */
export function matchSettledMailCopy(input: MatchSettledResult): MatchSettledMailCopy {
  const { contestTitle, winnerDisplayName } = input;

  if (input.isWinner) {
    return {
      subject: `You won ${contestTitle}`,
      preheader: 'The board is locked and your card is ready.',
      block: { text: '1st', color: '#0B7A50', size: 128 },
      headline: 'You took it.',
      body: 'The board is locked and your card is ready. Drop it in the chat before anyone asks who won.',
      ctaLabel: 'Share your win',
    };
  }

  if (input.honorTitle) {
    // On a push it shouts. Here the block does that.
    const title = input.honorTitle.replace(/!+$/u, '');
    return {
      subject: `${title} in ${contestTitle}`,
      preheader: 'That’s you. Your card is ready.',
      block: { text: title, color: '#D8371F', size: 56 },
      headline: 'That’s you.',
      body: `${contestTitle} is over and your card is ready. Send it to the group.`,
      ctaLabel: 'Share your card',
    };
  }

  if (winnerDisplayName) {
    return {
      subject: `${winnerDisplayName} won ${contestTitle}`,
      preheader: 'See where you landed.',
      block: { text: winnerDisplayName, color: '#0C7B88', size: 112 },
      headline: 'Took it.',
      body: 'The board is locked. See where you landed, then share your card while everyone’s still talking.',
      ctaLabel: 'See the final board',
    };
  }

  return {
    subject: `${contestTitle} is over`,
    preheader: 'No winner this time.',
    block: { text: 'Over.', color: '#4B37A6', size: 96 },
    headline: 'No winner this time.',
    body: 'The final board is up. See where everyone landed.',
    ctaLabel: 'See the final board',
  };
}

export function matchSettledMail(
  input: MatchSettledResult & { resultUrl: string; apiUrl: string },
): MailParts {
  const { ctaLabel, ...copy } = matchSettledMailCopy(input);

  return frontPageMail({
    ...copy,
    apiUrl: input.apiUrl,
    kicker: input.contestTitle,
    action: { label: ctaLabel, url: input.resultUrl },
  });
}
