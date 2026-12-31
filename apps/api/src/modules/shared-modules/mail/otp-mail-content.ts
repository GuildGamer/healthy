import type { MailArtFile } from './art/mail-art.js';
import { cardMail } from './layout/card-mail.js';
import { MAIL_COLOURS, type MailParts } from './layout/mail-document.js';

export type OtpMailKind = 'password-reset' | 'email-verification' | 'change-email';

const CODE_LIFE = 'Good for 5 minutes';
const NOT_YOU = 'Didn’t ask for this? You can ignore it.';

const OTP_MAIL: Record<
  OtpMailKind,
  { title: string; line: string; art: MailArtFile; background: string; tint: string }
> = {
  'email-verification': {
    title: 'Confirm your email',
    line: 'Type this code in the app.',
    art: 'confirm.png',
    background: MAIL_COLOURS.mint,
    tint: '#D5F6E6',
  },
  'password-reset': {
    title: 'Reset your password',
    line: 'Type this code in the app, then pick a new one.',
    art: 'lock.png',
    background: MAIL_COLOURS.teal,
    tint: '#D3F0F3',
  },
  'change-email': {
    title: 'Confirm your new email',
    line: 'Type this code in the app.',
    art: 'swap.png',
    background: MAIL_COLOURS.yellow,
    tint: '#FFF1BF',
  },
};

/** The code leads the subject, so it can be read without opening the email. */
export function otpMailContent(kind: OtpMailKind, otp: string, apiUrl: string): MailParts {
  const { title, line, art, background, tint } = OTP_MAIL[kind];

  return cardMail({
    apiUrl,
    subject: `${otp} is your Beatset code`,
    preheader: `${title}. ${CODE_LIFE}.`,
    background,
    art,
    title,
    lines: [line],
    code: { value: otp, tint, note: CODE_LIFE },
    footnote: NOT_YOU,
  });
}
