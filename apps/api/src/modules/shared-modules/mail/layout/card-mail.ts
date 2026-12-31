import { mailArtUrl, type MailArtFile } from '../art/mail-art.js';
import {
  DISPLAY_FONT,
  escapeHtml,
  fitWord,
  MAIL_COLOURS,
  type MailAction,
  mailButton,
  mailDocument,
  type MailParts,
  mailText,
  paragraph,
  TABLE,
  wordmark,
} from './mail-document.js';

const CARD_TEXT_WIDTH = 296;

/** A small drawing, a title and what to do, on one card. For codes and plain messages. */
export function cardMail(input: {
  apiUrl: string;
  subject: string;
  preheader: string;
  background: string;
  art: MailArtFile;
  title: string;
  lines: readonly string[];
  code?: { value: string; tint: string; note: string };
  action?: MailAction;
  /** Under the card. */
  footnote?: string;
}): MailParts {
  const { apiUrl, code, action, footnote } = input;
  const art = `<img src="${escapeHtml(mailArtUrl(apiUrl, input.art))}" width="154" height="132" alt="" style="display:block;border:0;margin:0 auto;" />`;
  const title = `<h1 style="margin:18px 0 0;${DISPLAY_FONT}font-size:${fitWord(input.title, 28, CARD_TEXT_WIDTH)}px;line-height:32px;letter-spacing:-0.8px;word-break:break-word;color:${MAIL_COLOURS.ink};">${escapeHtml(input.title)}</h1>`;
  const lines = input.lines
    .map((line, index) => paragraph(escapeHtml(line), { top: index === 0 ? 10 : 12 }))
    .join('');
  const codeHtml = code
    ? `<table ${TABLE} width="100%" style="margin:22px 0 0;border-collapse:separate;"><tr><td align="center" style="background:${code.tint};border-radius:18px;padding:20px 4px 19px;${DISPLAY_FONT}font-size:46px;line-height:52px;letter-spacing:1px;color:${MAIL_COLOURS.ink};">${escapeHtml(code.value)}</td></tr></table>${paragraph(escapeHtml(code.note), { top: 12, size: 15, color: MAIL_COLOURS.quiet })}`
    : '';

  return {
    subject: input.subject,
    text: mailText(
      [
        input.title,
        ...input.lines,
        ...(code ? [code.value, code.note] : []),
        ...(footnote ? [footnote] : []),
      ],
      action,
    ),
    html: mailDocument({
      background: input.background,
      preheader: input.preheader,
      content: `<div style="text-align:center;text-wrap:balance;">${wordmark(apiUrl, 26, 'center')}<table ${TABLE} width="100%" style="margin:22px 0 0;border-collapse:separate;"><tr><td align="center" style="background:${MAIL_COLOURS.paper};border-radius:28px;padding:30px 22px;">${art}${title}${lines}${codeHtml}${action ? mailButton(action) : ''}</td></tr></table>${footnote ? paragraph(escapeHtml(footnote), { top: 18, size: 15 }) : ''}</div>`,
    }),
  };
}
