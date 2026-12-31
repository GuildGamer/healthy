import type { MailConfig } from '../config/environment.js';
import { createLogMailer } from './log-mailer.js';
import { createSendByteMailer } from './sendbyte-mailer.js';
import { createSmtpMailer } from './smtp-mailer.js';

export type OtpMailMessage = {
  to: string;
  otp: string;
};

export type PasswordResetOtpMessage = OtpMailMessage;

export type PlainMailMessage = {
  to: string;
  subject: string;
  text: string;
  /** Branded HTML when present; transports fall back to wrapping `text`. */
  html?: string;
};

export type Mailer = {
  sendPasswordResetOtp(message: OtpMailMessage): Promise<void>;
  sendEmailVerificationOtp(message: OtpMailMessage): Promise<void>;
  sendChangeEmailOtp(message: OtpMailMessage): Promise<void>;
  sendMessage(message: PlainMailMessage): Promise<void>;
};

/** `apiUrl` is the public address of the API, which serves the pictures in a code email. */
export function createMailer(mail: MailConfig, apiUrl: string): Mailer {
  switch (mail.mode) {
    case 'log':
      return createLogMailer();
    case 'smtp':
      return createSmtpMailer(mail, apiUrl);
    case 'sendbyte':
      return createSendByteMailer(mail, apiUrl);
    default: {
      const unexpected: never = mail;
      throw new Error(`Unsupported mail provider: ${String(unexpected)}`);
    }
  }
}
