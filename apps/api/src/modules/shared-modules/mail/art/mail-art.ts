import { MAIL_ART } from './mail-art-data.js';

export type MailArtFile = keyof typeof MAIL_ART;

/** Change this when a picture changes: email apps keep the old one for a long time. */
const MAIL_ART_VERSION = 'v1';
export const MAIL_ART_PATH = `mail-art/${MAIL_ART_VERSION}`;

/** Where the API serves a picture. `apiUrl` is the public address of the API. */
export function mailArtUrl(apiUrl: string, file: MailArtFile): string {
  return `${apiUrl.replace(/\/+$/u, '')}/${MAIL_ART_PATH}/${file}`;
}

/** The PNG, or null for a name we do not have. */
export function readMailArt(file: string): Buffer | null {
  return Object.hasOwn(MAIL_ART, file)
    ? Buffer.from(MAIL_ART[file as MailArtFile], 'base64')
    : null;
}
