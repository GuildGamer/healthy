import {
  DISPLAY_FONT,
  escapeHtml,
  fitWord,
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

const NEWSPRINT = '#F3ECDD';
const PRESS_BLACK = '#14110D';
const BLOCK_TEXT_WIDTH = 322;

/** Tomorrow's paper: who won, in one block and one headline. For contest results. */
export function frontPageMail(input: {
  apiUrl: string;
  subject: string;
  preheader: string;
  /** The contest. */
  kicker: string;
  block: { text: string; color: string; size: number };
  headline: string;
  body: string;
  action: MailAction;
}): MailParts {
  const { block } = input;
  const masthead = `<table ${TABLE} width="100%"><tr><td align="center" style="padding:0 0 12px;border-bottom:4px solid ${PRESS_BLACK};">${wordmark(input.apiUrl, 34, 'center')}</td></tr></table>`;
  const kicker = `<p style="margin:14px 0 0;${TEXT_FONT}font-size:15px;line-height:20px;font-weight:700;color:${PRESS_BLACK};">${escapeHtml(input.kicker)}</p>`;
  const picture = `<table ${TABLE} width="100%" style="margin:14px 0 0;"><tr><td align="center" valign="middle" height="190" style="height:190px;padding:0 14px;background:${block.color};${DISPLAY_FONT}font-size:${fitWord(block.text, block.size, BLOCK_TEXT_WIDTH)}px;line-height:1;letter-spacing:-0.045em;word-break:break-word;color:${NEWSPRINT};">${escapeHtml(block.text)}</td></tr></table>`;
  const headline = `<h1 style="margin:20px 0 0;${DISPLAY_FONT}font-size:34px;line-height:38px;letter-spacing:-0.035em;color:${PRESS_BLACK};">${escapeHtml(input.headline)}</h1>`;

  return {
    subject: input.subject,
    text: mailText([input.kicker, `${block.text} ${input.headline}`, input.body], input.action),
    html: mailDocument({
      background: NEWSPRINT,
      preheader: input.preheader,
      content: `${masthead}${kicker}${picture}${headline}${paragraph(escapeHtml(input.body), { top: 12, color: PRESS_BLACK })}${mailButton(input.action, PRESS_BLACK)}`,
    }),
  };
}
