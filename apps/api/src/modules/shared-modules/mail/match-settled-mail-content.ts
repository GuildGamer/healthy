import { brandedMail, type MailParts } from './mail-layout.js';

export type MatchSettledMailCopy = {
  subject: string;
  headline: string;
  bodyLines: readonly string[];
  ctaLabel: string;
};

/**
 * Settlement mail that gets people into the result screen to share a card.
 * Voice: beat, board, card, chat — no health language, no em dashes.
 */
export function matchSettledMailCopy(input: {
  contestTitle: string;
  isWinner: boolean;
  winnerDisplayName: string | null;
  honorTitle?: string | null;
}): MatchSettledMailCopy {
  if (input.isWinner) {
    return {
      subject: `You won ${input.contestTitle}`,
      headline: 'You took it',
      bodyLines: [
        'The final board is locked. Open Beatset, grab your card, and drop it in the chat before anyone asks who won.',
      ],
      ctaLabel: 'Share your win',
    };
  }

  if (input.honorTitle) {
    return {
      subject: `${input.honorTitle} · ${input.contestTitle}`,
      headline: input.honorTitle,
      bodyLines: [
        `${input.contestTitle} is over. Your highlight card is ready. Open Beatset and send it to the crew.`,
      ],
      ctaLabel: 'Share your honor',
    };
  }

  if (input.winnerDisplayName) {
    return {
      subject: `${input.contestTitle} is settled`,
      headline: `${input.winnerDisplayName} took the top spot`,
      bodyLines: [
        'See where you landed, then share your card while the crew is still talking about it.',
      ],
      ctaLabel: 'See the final board',
    };
  }

  return {
    subject: `${input.contestTitle} is settled`,
    headline: 'The contest is over',
    bodyLines: [
      'The final board and share cards are in Beatset. Open up and send yours to the chat.',
    ],
    ctaLabel: 'See the final board',
  };
}

export function matchSettledMail(input: {
  contestTitle: string;
  isWinner: boolean;
  winnerDisplayName: string | null;
  honorTitle?: string | null;
  resultUrl: string;
}): MailParts {
  const copy = matchSettledMailCopy(input);

  return brandedMail({
    subject: copy.subject,
    eyebrow: input.contestTitle,
    headline: copy.headline,
    bodyLines: copy.bodyLines,
    preheader: copy.bodyLines[0],
    accentRail: input.isWinner ? '#4F3416' : '#1A2540',
    cta: {
      label: copy.ctaLabel,
      url: input.resultUrl,
    },
  });
}
