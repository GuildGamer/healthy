import {
  DISPLAY_FONT,
  escapeHtml,
  MAIL_COLOURS,
  type MailAction,
  mailButton,
  mailDocument,
  type MailParts,
  mailText,
  paragraph,
  TABLE,
  TEXT_FONT,
  wordmark,
} from './mail-document.js';

const BARS = 26;
const { ink: INK, paper: PAPER } = MAIL_COLOURS;
/** Outlook adds its own line height to an empty cell unless both are zero. */
const EMPTY = 'font-size:0;line-height:0;';

function barcode(): string {
  const bars = Array.from({ length: BARS }, (_, index) => {
    const width = index % 3 === 0 ? 8 : 5;
    return `<td width="${width}" style="width:${width}px;background:${INK};${EMPTY}">&nbsp;</td>`;
  });
  return `<table ${TABLE} width="100%" height="42" aria-hidden="true" style="height:42px;"><tr>${bars.join(`<td style="${EMPTY}">&nbsp;</td>`)}</tr></table>`;
}

/** A bite out of one side, where the stub tears off. */
function notch(background: string, side: 'left' | 'right'): string {
  const radius = side === 'left' ? '0 14px 14px 0' : '14px 0 0 14px';
  return `<td width="14" height="28" style="width:14px;height:28px;padding:0;background:${PAPER};${EMPTY}"><div style="width:14px;height:28px;background:${background};border-radius:${radius};">&nbsp;</div></td>`;
}

function valueSize(value: string): number {
  if (value.length <= 2) {
    return 140;
  }
  return value.length === 3 ? 118 : 88;
}

/** The ticket people share, with the email's own words under it. For recaps. */
export function ticketMail(input: {
  apiUrl: string;
  subject: string;
  preheader: string;
  background: string;
  /** "6", or a word such as "Blank". */
  value: string;
  what: string;
  /** Above the barcode. */
  stub: string;
  headline: string;
  body: string;
  action: MailAction;
}): MailParts {
  const { background, value } = input;
  const head = `<tr><td colspan="3" style="padding:24px 24px 22px;background:${PAPER};border-radius:22px 22px 0 0;">${wordmark(input.apiUrl, 24, 'left')}<p style="margin:30px 0 0;${DISPLAY_FONT}font-size:${valueSize(value)}px;line-height:1;letter-spacing:-0.045em;color:${INK};">${escapeHtml(value)}</p><p style="margin:10px 0 0;${DISPLAY_FONT}font-size:25px;line-height:30px;letter-spacing:-0.02em;color:${INK};">${escapeHtml(input.what)}</p></td></tr>`;
  const tear = `<tr>${notch(background, 'left')}<td style="background:${PAPER};padding:0 8px;"><div style="border-top:3px dashed #BFC1BF;${EMPTY}">&nbsp;</div></td>${notch(background, 'right')}</tr>`;
  const stub = `<tr><td colspan="3" style="padding:8px 24px 24px;background:${PAPER};border-radius:0 0 22px 22px;"><p style="margin:0 0 14px;${TEXT_FONT}font-size:16px;line-height:22px;font-weight:700;color:${INK};">${escapeHtml(input.stub)}</p>${barcode()}</td></tr>`;
  const headline = `<h1 style="margin:28px 0 0;${DISPLAY_FONT}font-size:30px;line-height:34px;letter-spacing:-0.03em;color:${INK};">${escapeHtml(input.headline)}</h1>`;

  return {
    subject: input.subject,
    text: mailText(
      [`${value} ${input.what}`, input.stub, input.headline, input.body],
      input.action,
    ),
    html: mailDocument({
      background,
      preheader: input.preheader,
      content: `<table ${TABLE} width="100%" style="border-collapse:separate;">${head}${tear}${stub}</table>${headline}${paragraph(escapeHtml(input.body), { top: 10 })}${mailButton(input.action)}`,
    }),
  };
}
