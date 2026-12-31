import { cardMail } from './layout/card-mail.js';
import { MAIL_COLOURS, type MailParts } from './layout/mail-document.js';

/** A message an operator sends to members. */
export function adminBroadcastMail(input: {
  title: string;
  text: string;
  apiUrl: string;
  openUrl: string;
}): MailParts {
  const lines = input.text
    .split(/\n+/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return cardMail({
    apiUrl: input.apiUrl,
    subject: input.title,
    preheader: lines[0] ?? '',
    background: MAIL_COLOURS.violet,
    art: 'megaphone.png',
    title: input.title,
    lines,
    action: { label: 'Open Beatset', url: input.openUrl },
  });
}

/** Sent when a superadmin creates an operator. Never carries the password. */
export function operatorInviteMail(input: {
  name: string;
  email: string;
  adminAppUrl: string;
  apiUrl: string;
}): MailParts {
  const [firstName = ''] = input.name.trim().split(/\s+/u);

  return cardMail({
    apiUrl: input.apiUrl,
    subject: 'You’re an operator on Beatset',
    preheader: 'Your admin account is ready.',
    background: MAIL_COLOURS.pink,
    art: 'key.png',
    title: firstName ? `You’re on the team, ${firstName}` : 'You’re on the team',
    lines: [`Sign in as ${input.email} with the password you were given.`],
    action: { label: 'Open admin', url: input.adminAppUrl },
  });
}
