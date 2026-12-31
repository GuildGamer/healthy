import { describe, expect, it } from 'vitest';
import { adminBroadcastMail, operatorInviteMail } from './admin-mail-content.js';
import { readMailArt } from './art/mail-art.js';
import { fitWord, type MailParts } from './layout/mail-document.js';
import { matchSettledMail } from './match-settled-mail-content.js';
import { otpMailContent } from './otp-mail-content.js';
import { periodRecapMail, recapMailTone } from './period-recap-mail-content.js';

const apiUrl = 'https://api.example.com';

const recap = (extras: Partial<Parameters<typeof periodRecapMail>[0]> = {}) =>
  periodRecapMail({
    period: 'week',
    periodLabel: 'Dec 21–27',
    activeDays: 6,
    highlightLine: '240 push-ups',
    reportUrl: 'https://beatset.tech/progress/report?period=week&on=2026-12-27',
    homeUrl: 'https://beatset.tech/open',
    apiUrl,
    ...extras,
  });

const settled = (extras: Partial<Parameters<typeof matchSettledMail>[0]> = {}) =>
  matchSettledMail({
    contestTitle: 'Office push-ups',
    isWinner: false,
    winnerDisplayName: 'Ada',
    resultUrl: 'https://beatset.tech/matches/m1/result',
    apiUrl,
    ...extras,
  });

const EVERY_MAIL: Record<string, MailParts> = {
  verify: otpMailContent('email-verification', '481920', apiUrl),
  reset: otpMailContent('password-reset', '307564', apiUrl),
  change: otpMailContent('change-email', '852119', apiUrl),
  broadcast: adminBroadcastMail({
    title: 'Groups can now run for a month.',
    text: 'Pick four weeks.',
    apiUrl,
    openUrl: 'https://beatset.tech/open',
  }),
  invite: operatorInviteMail({
    name: 'Tolu Adeyemi',
    email: 'tolu@beatset.tech',
    adminAppUrl: 'https://admin.example.com',
    apiUrl,
  }),
  recap: recap(),
  quiet: recap({ activeDays: 0, highlightLine: null }),
  won: settled({ isWinner: true }),
  honor: settled({ honorTitle: 'Comeback King!' }),
  lost: settled(),
  nobody: settled({ winnerDisplayName: null }),
};

describe.each(Object.entries(EVERY_MAIL))('the %s email', (_, mail) => {
  it('only uses pictures the API really has', () => {
    const sources = [...mail.html.matchAll(/<img src="([^"]+)"/gu)].map((match) => match[1] ?? '');
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      expect(source.startsWith(`${apiUrl}/mail-art/`)).toBe(true);
      expect(readMailArt(source.split('/').at(-1) ?? '')).not.toBeNull();
    }
  });

  it('reads as a plain message too, in our voice', () => {
    expect(mail.subject.length).toBeGreaterThan(0);
    expect(mail.text.length).toBeGreaterThan(20);
    expect(`${mail.subject}${mail.text}${mail.html}`).not.toMatch(/—|undefined|null/u);
  });

  it('draws nothing Gmail would drop', () => {
    expect(mail.html).not.toMatch(/<svg|data:image|<script|display:flex/u);
  });
});

describe('otpMailContent', () => {
  it('puts the code in the subject and the body, whole, so it can be copied', () => {
    const { subject, text, html } = otpMailContent('password-reset', '307564', apiUrl);
    expect(subject).toBe('307564 is your Beatset code');
    expect(html).toContain('>307564<');
    expect(text).toContain('307564');
    expect(text).toContain('Reset your password');
  });
});

describe('adminBroadcastMail', () => {
  it('escapes what an operator types and keeps their paragraphs', () => {
    const { html } = adminBroadcastMail({
      title: 'Hi <b>',
      text: 'One & two\n\nThree',
      apiUrl,
      openUrl: 'https://beatset.tech/open?a=1&b=2',
    });
    expect(html).toContain('Hi &lt;b&gt;');
    expect(html).toContain('One &amp; two</p>');
    expect(html).toContain('>Three</p>');
    expect(html).toContain('open?a=1&amp;b=2');
  });
});

describe('periodRecapMail', () => {
  it('leads with the days, and what they did most', () => {
    const { subject, html, text } = recap();
    expect(subject).toBe('Your week: 6 days active');
    expect(html).toContain('Dec 21–27. 240 push-ups');
    expect(html).toContain('See your week');
    expect(text).toContain('6 days active');
  });

  it('names the month and the year', () => {
    expect(recap({ period: 'month', periodLabel: 'December', activeDays: 1 }).subject).toBe(
      'Your December: 1 day active',
    );
    const year = recap({ period: 'year', periodLabel: '2026', activeDays: 212 });
    expect(year.subject).toBe('Your 2026: 212 days active');
    expect(year.text).toContain('More days on than off.');
    expect(recap({ period: 'year', periodLabel: '2026', activeDays: 90 }).text).not.toContain(
      'More days on than off.',
    );
  });

  it('does not say "almost" about a full week', () => {
    expect(recap({ activeDays: 7 }).text).toContain('Every single day.');
  });

  it('sends a quiet week to the day deck', () => {
    const { subject, html } = recap({ activeDays: 0, highlightLine: null });
    expect(subject).toBe('Your week is blank');
    expect(html).toContain('Do a set');
    expect(html).toContain('https://beatset.tech/open"');
    expect(html).not.toContain('progress/report');
  });
});

describe('recapMailTone', () => {
  it('buckets a week by active days', () => {
    expect([0, 2, 4, 6, 7].map((days) => recapMailTone(days, 'week'))).toEqual([
      'quiet',
      'warm',
      'hot',
      'fire',
      'fire',
    ]);
  });
});

describe('fitWord', () => {
  it('keeps a long name inside the block', () => {
    expect(fitWord('Ada', 112, 322)).toBe(112);
    expect(fitWord('Oluwaseunfunmi', 112, 322)).toBeLessThan(35);
    expect(fitWord('Comeback King', 56, 322)).toBeGreaterThan(50);
  });
});
