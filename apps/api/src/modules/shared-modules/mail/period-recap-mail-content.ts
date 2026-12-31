import type { PeriodReportPeriod } from '@product/contract';
import { MAIL_COLOURS, type MailParts } from './layout/mail-document.js';
import { ticketMail } from './layout/ticket-mail.js';

export type RecapMailTone = 'quiet' | 'warm' | 'hot' | 'fire';

type RecapCopy = {
  headline: string;
  body: string;
};

/** Approximate days in the period window for tone buckets. */
export function periodCapacity(period: PeriodReportPeriod): number {
  if (period === 'week') {
    return 7;
  }
  if (period === 'month') {
    return 30;
  }
  return 365;
}

/**
 * Quiet = nothing logged. Warm / hot / fire follow week fractions
 * (1–3 / 4–5 / 6–7) scaled to the period length.
 */
export function recapMailTone(activeDays: number, period: PeriodReportPeriod): RecapMailTone {
  if (activeDays <= 0) {
    return 'quiet';
  }

  const capacity = periodCapacity(period);
  const ratio = activeDays / capacity;
  if (ratio >= 6 / 7) {
    return 'fire';
  }
  if (ratio >= 4 / 7) {
    return 'hot';
  }
  return 'warm';
}

const PERIOD_WORD: Record<PeriodReportPeriod, string> = {
  week: 'week',
  month: 'month',
  year: 'year',
};

const COPY: Record<RecapMailTone, (periodWord: string) => readonly RecapCopy[]> = {
  quiet: (periodWord) => [
    {
      headline: 'Easy fix.',
      body: `Nothing went on the board this ${periodWord}. One set changes that.`,
    },
  ],
  warm: (periodWord) => [
    {
      headline: 'A few days in.',
      body: `You showed up this ${periodWord}. Next one’s there if you want to climb.`,
    },
    {
      headline: 'You’re on the board.',
      body: `Some days locked in this ${periodWord}. Keep going when you’re back in.`,
    },
  ],
  hot: (periodWord) => [
    {
      headline: 'Most days covered.',
      body: `You were around a lot this ${periodWord}. Keep that energy when you open the app.`,
    },
    {
      headline: `Solid ${periodWord}.`,
      body: 'You hit most days. That’s a real presence on the board.',
    },
  ],
  fire: (periodWord) => [
    {
      headline: 'Almost every day.',
      body: `This ${periodWord} was yours. Your card is ready for the chat.`,
    },
    {
      headline: 'You ran the table.',
      body: 'Barely missed a day. Your card is ready for the chat.',
    },
  ],
};

/** Lines that are only true of these, so they are not in the pool. */
const FULL_WEEK: RecapCopy = {
  headline: 'Every single day.',
  body: 'Seven for seven. Your card is ready for the chat.',
};
const BIG_YEAR: RecapCopy = {
  headline: 'That was a year.',
  body: 'More days on than off. Your card is ready for the chat.',
};

/** Stable pick so the same period label keeps the same line. */
export function pickRecapCopy(
  tone: RecapMailTone,
  period: PeriodReportPeriod,
  seed: string,
): RecapCopy {
  const options = COPY[tone](PERIOD_WORD[period]);
  const index = hashSeed(seed) % options.length;
  return options[index]!;
}

function hashSeed(seed: string): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function recapCopy(input: {
  period: PeriodReportPeriod;
  periodLabel: string;
  activeDays: number;
}): RecapCopy {
  const { period, periodLabel, activeDays } = input;
  if (period === 'week' && activeDays >= periodCapacity('week')) {
    return FULL_WEEK;
  }
  if (period === 'year' && activeDays > periodCapacity('year') / 2) {
    return BIG_YEAR;
  }
  return pickRecapCopy(recapMailTone(activeDays, period), period, `${periodLabel}:${activeDays}`);
}

/** "Your week", "Your December", "Your 2026". */
function periodName(period: PeriodReportPeriod, periodLabel: string): string {
  return period === 'week' ? 'Your week' : `Your ${periodLabel}`;
}

/**
 * A recap goes out as the ticket people share: days active, and what they did
 * most. `highlightLine` is that activity, already worded, such as "240 push-ups".
 *
 * A quiet period sends people to the day deck (`homeUrl`); an active one opens
 * the report (`reportUrl`).
 */
export function periodRecapMail(input: {
  period: PeriodReportPeriod;
  periodLabel: string;
  activeDays: number;
  highlightLine: string | null;
  reportUrl: string;
  homeUrl: string;
  apiUrl: string;
}): MailParts {
  const { period, periodLabel, activeDays, highlightLine, apiUrl } = input;
  const { headline, body } = recapCopy(input);
  const name = periodName(period, periodLabel);
  const shared = { apiUrl, headline, body, background: MAIL_COLOURS.pink };

  if (activeDays <= 0) {
    return ticketMail({
      ...shared,
      subject: `${name} is blank`,
      preheader: 'One set changes that.',
      value: 'Blank',
      what: `this ${PERIOD_WORD[period]}`,
      stub: 'Still good for one set',
      action: { label: 'Do a set', url: input.homeUrl },
    });
  }

  const what = activeDays === 1 ? 'day active' : 'days active';
  return ticketMail({
    ...shared,
    subject: `${name}: ${activeDays} ${what}`,
    preheader: `${headline} ${body}`,
    value: String(activeDays),
    what,
    stub: highlightLine ? `${periodLabel}. ${highlightLine}` : periodLabel,
    action: { label: `See your ${PERIOD_WORD[period]}`, url: input.reportUrl },
  });
}
