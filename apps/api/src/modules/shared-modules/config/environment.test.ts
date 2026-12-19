import { describe, expect, it } from 'vitest';
import { readEnvironment } from './environment.js';

describe('readEnvironment', () => {
  it('defaults to local, in-process scheduling', () => {
    const environment = readEnvironment({});

    expect(environment.isProd).toBe(false);
    expect(environment.isLocal).toBe(true);
    expect(environment.isStaging).toBe(false);
    expect(environment.schedulerMode).toBe('in_process');
    expect(environment.reminderDispatchSecret).toBeNull();
    expect(environment.mail).toEqual({ mode: 'log' });
    expect(environment.evidenceVision).toEqual({ mode: 'accept' });
    expect(environment.appleIap).toEqual({ mode: 'disabled' });
    expect(environment.googlePlay).toEqual({ mode: 'disabled' });
    expect(environment.storage).toEqual({ mode: 'disabled' });
    expect(environment.adminAppUrl).toBe('http://localhost:3001');
    expect(environment.websiteUrl).toBe('https://beatset.tech');
    expect(environment.betterAuthSecret).toBe('dev-only-change-me-before-production');
    expect(environment.betterAuthUrl).toBe('http://localhost:3000');
    expect(environment.adminBootstrapEmail).toBeNull();
    expect(environment.proofClipEncoding).toEqual({
      bitRate: 3_000_000,
      frameRate: 30,
      width: 1080,
      height: 1920,
    });
    expect(environment.proofClipMaxDurationSeconds).toBe(3_600);
    expect(environment.proofClipMaxBytes).toBe(512 * 1024 * 1024);
    expect(environment.proofClipPosterMaxBytes).toBe(5 * 1024 * 1024);
  });

  it('keeps a valid proof-clip encoding override', () => {
    const environment = readEnvironment({
      PROOF_CLIP_BIT_RATE: '800000',
      PROOF_CLIP_FRAME_RATE: '20',
      PROOF_CLIP_WIDTH: '640',
      PROOF_CLIP_HEIGHT: '1136',
    });

    expect(environment.proofClipEncoding).toEqual({
      bitRate: 800_000,
      frameRate: 20,
      width: 640,
      height: 1136,
    });
  });

  it('refuses a proof-clip bitrate above the share ceiling', () => {
    expect(() => readEnvironment({ PROOF_CLIP_BIT_RATE: '3000001' })).toThrow(
      /PROOF_CLIP_BIT_RATE/,
    );
  });

  it('refuses 4K proof-clip dimensions', () => {
    expect(() => readEnvironment({ PROOF_CLIP_WIDTH: '2160' })).toThrow(/PROOF_CLIP_WIDTH/);
    expect(() => readEnvironment({ PROOF_CLIP_HEIGHT: '3840' })).toThrow(
      /PROOF_CLIP_HEIGHT/,
    );
  });

  it('refuses an odd proof-clip width', () => {
    expect(() => readEnvironment({ PROOF_CLIP_WIDTH: '721' })).toThrow(/PROOF_CLIP_WIDTH/);
  });

  const deployedStorage = {
    STORAGE_PROVIDER: 'r2',
    STORAGE_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
    STORAGE_REGION: 'auto',
    STORAGE_BUCKET: 'healthy-clips',
    STORAGE_ACCESS_KEY_ID: 'key',
    STORAGE_SECRET_ACCESS_KEY: 'secret',
  } as const;

  const deployedAuth = {
    BETTER_AUTH_SECRET: 'test-better-auth-secret',
    BETTER_AUTH_URL: 'https://api.example.com',
  } as const;

  it('treats only production as production', () => {
    const production = readEnvironment({
      NODE_ENV: 'production',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USER: 'mailer',
      SMTP_PASS: 'secret',
      SMTP_FROM: 'noreply@example.com',
      EVIDENCE_VISION_API_KEY: 'sk-test',
      ...deployedStorage,
      ...deployedAuth,
    });

    expect(production.isProd).toBe(true);
    expect(production.betterAuthSecret).toBe('test-better-auth-secret');
    expect(production.betterAuthUrl).toBe('https://api.example.com');
    expect(production.isLocal).toBe(false);
    expect(production.isStaging).toBe(false);
    expect(production.storage.mode).toBe('s3');
    expect(readEnvironment({ NODE_ENV: 'development' }).isLocal).toBe(true);
    expect(readEnvironment({ NODE_ENV: 'test' }).isLocal).toBe(true);
  });

  it('requires a real mailbox on staging and does not pin it as local', () => {
    expect(() => readEnvironment({ NODE_ENV: 'staging' })).toThrow(/outside local development/);

    const staging = readEnvironment({
      NODE_ENV: 'staging',
      EMAIL_PROVIDER: 'sendbyte',
      SEND_BYTE_LIVE_KEY: 'sk_live_test',
      ...deployedStorage,
      ...deployedAuth,
    });

    expect(staging.isProd).toBe(false);
    expect(staging.isLocal).toBe(false);
    expect(staging.isStaging).toBe(true);
    expect(staging.mail).toEqual({
      mode: 'sendbyte',
      apiKey: 'sk_live_test',
      from: 'Beatset <hello@gethealthyapp.com>',
    });
  });

  it('requires object storage outside local development', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'staging',
        EMAIL_PROVIDER: 'sendbyte',
        SEND_BYTE_LIVE_KEY: 'sk_live_test',
      }),
    ).toThrow(/STORAGE_PROVIDER/);
  });

  it('accepts external scheduling when a dispatch secret is present', () => {
    const environment = readEnvironment({
      REMINDER_SCHEDULER_MODE: 'external',
      REMINDER_DISPATCH_SECRET: 'shared-secret',
    });

    expect(environment.schedulerMode).toBe('external');
    expect(environment.reminderDispatchSecret).toBe('shared-secret');
  });

  it('refuses external scheduling without a dispatch secret', () => {
    expect(() => readEnvironment({ REMINDER_SCHEDULER_MODE: 'external' })).toThrow(
      /REMINDER_DISPATCH_SECRET is required/,
    );
  });

  it('rejects an unrecognised scheduler mode', () => {
    expect(() => readEnvironment({ REMINDER_SCHEDULER_MODE: 'cron-ish' })).toThrow(
      /must be 'in_process' or 'external'/,
    );
  });

  it('treats blank values as absent', () => {
    const environment = readEnvironment({
      REMINDER_DISPATCH_SECRET: '   ',
      EXPO_ACCESS_TOKEN: '',
    });

    expect(environment.reminderDispatchSecret).toBeNull();
    expect(environment.expoAccessToken).toBeNull();
  });

  it('treats SMTP 0s as the local log mailer', () => {
    const environment = readEnvironment({
      SMTP_HOST: '0',
      SMTP_PORT: '0',
      SMTP_USER: '0',
      SMTP_PASS: '0',
      SMTP_FROM: '0',
    });

    expect(environment.mail).toEqual({ mode: 'log' });
  });

  it('reads a complete SMTP transport', () => {
    const environment = readEnvironment({
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USER: 'mailer',
      SMTP_PASS: 'secret',
      SMTP_FROM: 'Beatset <noreply@example.com>',
    });

    expect(environment.mail).toEqual({
      mode: 'smtp',
      host: 'smtp.example.com',
      port: 587,
      user: 'mailer',
      pass: 'secret',
      from: 'Beatset <noreply@example.com>',
    });
  });

  it('refuses a partial SMTP config in any environment', () => {
    expect(() => readEnvironment({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '0' })).toThrow(
      /all be real values/,
    );
  });

  it('refuses production without a complete SMTP transport', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'production',
        EVIDENCE_VISION_API_KEY: 'sk-test',
        ...deployedStorage,
      }),
    ).toThrow(/required in production/);
  });

  it('treats a missing vision key as the local accept stub', () => {
    const environment = readEnvironment({ EVIDENCE_VISION_API_KEY: '0' });

    expect(environment.evidenceVision).toEqual({ mode: 'accept' });
  });

  it('reads an OpenAI vision key', () => {
    const environment = readEnvironment({
      EVIDENCE_VISION_API_KEY: 'sk-live',
      EVIDENCE_VISION_MODEL: 'gpt-4o',
    });

    expect(environment.evidenceVision).toEqual({
      mode: 'openai',
      apiKey: 'sk-live',
      model: 'gpt-4o',
    });
  });

  it('defaults a bare OpenAI key to gpt-4o-mini', () => {
    const environment = readEnvironment({ EVIDENCE_VISION_API_KEY: 'sk-live' });

    expect(environment.evidenceVision).toEqual({
      mode: 'openai',
      apiKey: 'sk-live',
      model: 'gpt-4o-mini',
    });
  });

  it('reads a Gemini vision provider', () => {
    const environment = readEnvironment({
      EVIDENCE_VISION_PROVIDER: 'gemini',
      EVIDENCE_VISION_API_KEY: 'gemini-live',
    });

    expect(environment.evidenceVision).toEqual({
      mode: 'gemini',
      apiKey: 'gemini-live',
      model: 'gemini-3.8-flash',
    });
  });

  it('reads an OpenAI-compatible vision host', () => {
    const environment = readEnvironment({
      EVIDENCE_VISION_PROVIDER: 'openai-compatible',
      EVIDENCE_VISION_API_KEY: 'gsk-live',
      EVIDENCE_VISION_MODEL: 'meta-llama/llama-4-scout-17b-16e-instruct',
      EVIDENCE_VISION_BASE_URL: 'https://api.groq.com/openai/v1',
    });

    expect(environment.evidenceVision).toEqual({
      mode: 'openai-compatible',
      apiKey: 'gsk-live',
      model: 'meta-llama/llama-4-scout-17b-16e-instruct',
      baseUrl: 'https://api.groq.com/openai/v1',
    });
  });

  it('refuses an explicit vision provider without its key', () => {
    expect(() =>
      readEnvironment({ EVIDENCE_VISION_PROVIDER: 'gemini', EVIDENCE_VISION_API_KEY: '0' }),
    ).toThrow(/EVIDENCE_VISION_API_KEY is required when EVIDENCE_VISION_PROVIDER is gemini/);
  });

  it('refuses an OpenAI-compatible host without a base URL or model', () => {
    expect(() =>
      readEnvironment({
        EVIDENCE_VISION_PROVIDER: 'openai-compatible',
        EVIDENCE_VISION_API_KEY: 'gsk-live',
        EVIDENCE_VISION_MODEL: 'some-model',
      }),
    ).toThrow(/EVIDENCE_VISION_BASE_URL is required/);

    expect(() =>
      readEnvironment({
        EVIDENCE_VISION_PROVIDER: 'openai-compatible',
        EVIDENCE_VISION_API_KEY: 'gsk-live',
        EVIDENCE_VISION_BASE_URL: 'https://api.groq.com/openai/v1',
      }),
    ).toThrow(/EVIDENCE_VISION_MODEL is required/);
  });

  it('refuses an unknown vision provider', () => {
    expect(() => readEnvironment({ EVIDENCE_VISION_PROVIDER: 'rekognition' })).toThrow(
      /EVIDENCE_VISION_PROVIDER must be 'accept', 'openai', 'gemini', 'openai-compatible'/,
    );
  });

  it('refuses the accept stub in production', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'production',
        EMAIL_PROVIDER: 'sendbyte',
        SEND_BYTE_LIVE_KEY: 'sk_live_test',
        EVIDENCE_VISION_PROVIDER: 'accept',
        EVIDENCE_VISION_API_KEY: 'sk-test',
        ...deployedStorage,
      }),
    ).toThrow(/EVIDENCE_VISION_PROVIDER=accept is not allowed/);
  });

  it('refuses production without a vision key', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'production',
        SMTP_HOST: 'smtp.example.com',
        SMTP_PORT: '587',
        SMTP_USER: 'mailer',
        SMTP_PASS: 'secret',
        SMTP_FROM: 'noreply@example.com',
        ...deployedStorage,
      }),
    ).toThrow(/EVIDENCE_VISION_API_KEY is required/);
  });

  it('enables Apple IAP in sandbox without an App Apple ID', () => {
    const environment = readEnvironment({
      APPLE_ENVIRONMENT: 'sandbox',
      APPLE_BUNDLE_ID: 'com.healthyapp.app',
    });

    expect(environment.appleIap).toEqual({
      mode: 'enabled',
      bundleId: 'com.healthyapp.app',
      environment: 'Sandbox',
      appAppleId: null,
    });
  });

  it('requires APPLE_APP_APPLE_ID in the production Apple environment', () => {
    expect(() => readEnvironment({ APPLE_ENVIRONMENT: 'production' })).toThrow(
      /APPLE_APP_APPLE_ID is required/,
    );
  });

  it('enables production Apple IAP when an App Apple ID is set', () => {
    const environment = readEnvironment({
      APPLE_ENVIRONMENT: 'production',
      APPLE_APP_APPLE_ID: '1234567890',
    });

    expect(environment.appleIap).toEqual({
      mode: 'enabled',
      bundleId: 'com.healthyapp.app',
      environment: 'Production',
      appAppleId: 1_234_567_890,
    });
  });

  it('rejects an unknown APPLE_ENVIRONMENT', () => {
    expect(() => readEnvironment({ APPLE_ENVIRONMENT: 'staging' })).toThrow(
      /APPLE_ENVIRONMENT must be 'sandbox' or 'production'/,
    );
  });

  it('enables Google Play when a service-account JSON is set', () => {
    const environment = readEnvironment({
      GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: JSON.stringify({
        client_email: 'eas-play-submit@beatset-app.iam.gserviceaccount.com',
        private_key: '-----BEGIN PRIVATE KEY-----\nTEST\n-----END PRIVATE KEY-----\n',
      }),
    });

    expect(environment.googlePlay).toEqual({
      mode: 'enabled',
      packageName: 'com.beatset.app',
      serviceAccountJson: expect.stringContaining('eas-play-submit'),
    });
  });

  it('rejects invalid Google Play service-account JSON', () => {
    expect(() =>
      readEnvironment({ GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: '{not-json' }),
    ).toThrow(/GOOGLE_PLAY_SERVICE_ACCOUNT_JSON must be a service-account JSON/);
  });

  it('uses SendByte when the live key is set and no provider is chosen', () => {
    const environment = readEnvironment({
      SEND_BYTE_LIVE_KEY: 'sk_live_test',
    });

    expect(environment.mail).toEqual({
      mode: 'sendbyte',
      apiKey: 'sk_live_test',
      from: 'Beatset <hello@gethealthyapp.com>',
    });
  });

  it('reads an explicit SendByte mailbox and always names Beatset', () => {
    const bare = readEnvironment({
      EMAIL_PROVIDER: 'SendByte',
      SEND_BYTE_LIVE_KEY: 'sk_live_test',
      MAIL_FROM: 'hello@gethealthyapp.com',
    });
    const alreadyNamed = readEnvironment({
      EMAIL_PROVIDER: 'SendByte',
      SEND_BYTE_LIVE_KEY: 'sk_live_test',
      MAIL_FROM: 'Ops <ops@gethealthyapp.com>',
    });

    expect(bare.mail).toEqual({
      mode: 'sendbyte',
      apiKey: 'sk_live_test',
      from: 'Beatset <hello@gethealthyapp.com>',
    });
    expect(alreadyNamed.mail).toEqual({
      mode: 'sendbyte',
      apiKey: 'sk_live_test',
      from: 'Beatset <ops@gethealthyapp.com>',
    });
  });

  it('keeps SMTP when that provider is selected beside a SendByte key', () => {
    const environment = readEnvironment({
      EMAIL_PROVIDER: 'smtp',
      SEND_BYTE_LIVE_KEY: 'sk_live_test',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USER: 'mailer',
      SMTP_PASS: 'secret',
      SMTP_FROM: 'noreply@example.com',
    });

    expect(environment.mail).toEqual({
      mode: 'smtp',
      host: 'smtp.example.com',
      port: 587,
      user: 'mailer',
      pass: 'secret',
      from: 'Beatset <noreply@example.com>',
    });
  });

  it('treats a blank SendByte key as the local log mailer', () => {
    const environment = readEnvironment({
      EMAIL_PROVIDER: 'sendbyte',
      SEND_BYTE_LIVE_KEY: '0',
    });

    expect(environment.mail).toEqual({ mode: 'log' });
  });

  it('boots production on SendByte without SMTP', () => {
    const environment = readEnvironment({
      NODE_ENV: 'production',
      EMAIL_PROVIDER: 'sendbyte',
      SEND_BYTE_LIVE_KEY: 'sk_live_test',
      EVIDENCE_VISION_API_KEY: 'sk-test',
      ...deployedStorage,
      ...deployedAuth,
    });

    expect(environment.mail).toEqual({
      mode: 'sendbyte',
      apiKey: 'sk_live_test',
      from: 'Beatset <hello@gethealthyapp.com>',
    });
  });

  it('refuses production SendByte without a key', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'production',
        EMAIL_PROVIDER: 'sendbyte',
        EVIDENCE_VISION_API_KEY: 'sk-test',
        ...deployedStorage,
      }),
    ).toThrow(/SEND_BYTE_LIVE_KEY is required/);
  });

  it('refuses the log mailer in production', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'production',
        EMAIL_PROVIDER: 'log',
        EVIDENCE_VISION_API_KEY: 'sk-test',
        ...deployedStorage,
      }),
    ).toThrow(/EMAIL_PROVIDER=log is not allowed/);
  });

  it('refuses a deployed environment without a Better Auth secret', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'production',
        EMAIL_PROVIDER: 'sendbyte',
        SEND_BYTE_LIVE_KEY: 'sk_live_test',
        EVIDENCE_VISION_API_KEY: 'sk-test',
        BETTER_AUTH_URL: 'https://api.example.com',
        ...deployedStorage,
      }),
    ).toThrow(/BETTER_AUTH_SECRET is required/);
  });

  it('refuses a deployed environment without a Better Auth URL', () => {
    expect(() =>
      readEnvironment({
        NODE_ENV: 'staging',
        EMAIL_PROVIDER: 'sendbyte',
        SEND_BYTE_LIVE_KEY: 'sk_live_test',
        BETTER_AUTH_SECRET: 'test-better-auth-secret',
        ...deployedStorage,
      }),
    ).toThrow(/BETTER_AUTH_URL is required/);
  });

  it('rejects an unknown email provider', () => {
    expect(() => readEnvironment({ EMAIL_PROVIDER: 'zeptomail' })).toThrow(
      /EMAIL_PROVIDER must be 'log', 'smtp', 'sendbyte'/,
    );
  });
});
