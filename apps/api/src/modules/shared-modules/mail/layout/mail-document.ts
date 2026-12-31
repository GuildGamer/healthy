import { mailArtUrl } from '../art/mail-art.js';

export type MailParts = {
  subject: string;
  text: string;
  html: string;
};

export type MailAction = { label: string; url: string };

export const MAIL_COLOURS = {
  ink: '#0B1220',
  quiet: '#5B6472',
  paper: '#FFFDF6',
  mint: '#3DDC97',
  teal: '#4EC3D0',
  yellow: '#FFD23F',
  violet: '#998CEA',
  pink: '#F27DB0',
} as const;

export const TABLE = 'role="presentation" cellspacing="0" cellpadding="0" border="0"';
export const TEXT_FONT = "font-family:-apple-system,'Segoe UI',Roboto,Arial,Helvetica,sans-serif;";
/**
 * Archivo Black where the email app loads web fonts (Apple Mail), and the
 * heaviest plain face everywhere else (Gmail, Outlook). Archivo Black has one
 * weight, so nothing may thicken it further.
 */
export const DISPLAY_FONT =
  "font-family:'Archivo Black','Arial Black',Arial,Helvetica,sans-serif;font-weight:900;font-synthesis:none;";

const WORDMARK_RATIO = 430 / 102;

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function wordmark(apiUrl: string, height: number, align: 'left' | 'center'): string {
  const width = Math.round(height * WORDMARK_RATIO);
  const src = escapeHtml(mailArtUrl(apiUrl, 'wordmark.png'));
  const margin = align === 'center' ? '0 auto' : '0';
  return `<img src="${src}" width="${width}" height="${height}" alt="Beatset" style="display:block;border:0;margin:${margin};${TEXT_FONT}font-size:20px;font-weight:700;color:${MAIL_COLOURS.ink};" />`;
}

/** `text` may already hold markup, so callers escape what people typed. */
export function paragraph(text: string, options: { top: number; size?: number; color?: string }) {
  const { top, size = 17, color = MAIL_COLOURS.ink } = options;
  return `<p style="margin:${top}px 0 0;${TEXT_FONT}font-size:${size}px;line-height:${size + 8}px;color:${color};">${text}</p>`;
}

export function mailButton(action: MailAction, background: string = MAIL_COLOURS.ink): string {
  return `<table ${TABLE} width="100%" style="margin:24px 0 0;border-collapse:separate;"><tr><td align="center" style="background:${background};border-radius:16px;"><a href="${escapeHtml(action.url)}" style="display:block;padding:17px 20px;${TEXT_FONT}font-size:17px;line-height:22px;font-weight:700;color:#FFFFFF;text-decoration:none;">${escapeHtml(action.label)}</a></td></tr></table>`;
}

/**
 * The largest size, up to `max`, at which the longest word stays on one line.
 * Measured for the widest face we may get, because nobody can check afterwards.
 */
export function fitWord(text: string, max: number, width: number): number {
  const longest = Math.max(1, ...text.split(/\s+/u).map((word) => [...word].length));
  return Math.max(24, Math.min(max, Math.floor(width / (longest * 0.72))));
}

/** One column on one colour, 420 wide at most. `preheader` is the grey line in the inbox. */
export function mailDocument(input: {
  background: string;
  preheader: string;
  content: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo+Black&amp;display=swap">
</head>
<body style="margin:0;padding:0;background:${input.background};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(input.preheader)}</div>
<table ${TABLE} width="100%" style="background:${input.background};"><tr><td align="center" style="padding:32px 20px 36px;"><table ${TABLE} width="100%" style="max-width:420px;text-align:left;"><tr><td>${input.content}</td></tr></table></td></tr></table>
</body>
</html>`;
}

/** The plain version, for people whose email app shows no design at all. */
export function mailText(lines: readonly string[], action?: MailAction): string {
  return [...lines, ...(action ? [`${action.label}: ${action.url}`] : []), 'Beatset']
    .filter((line) => line.length > 0)
    .join('\n\n');
}
